//go:build linux

package main

/*
#cgo pkg-config: x11 xtst
#include <X11/Xlib.h>
#include <X11/keysym.h>
#include <X11/extensions/XTest.h>
#include <stdlib.h>

static Display* pc_open_display(void) {
  return XOpenDisplay(NULL);
}

static int pc_send_key(Display* dpy, unsigned long keysym) {
  if (!dpy) return 0;
  KeyCode kc = XKeysymToKeycode(dpy, (KeySym)keysym);
  if (kc == 0) return 0;
  XTestFakeKeyEvent(dpy, kc, True, CurrentTime);
  XTestFakeKeyEvent(dpy, kc, False, CurrentTime);
  XFlush(dpy);
  XSync(dpy, False);
  return 1;
}
*/
import "C"

import (
	"fmt"
	"sync"
)

type linuxKeyInjector struct {
	mu  sync.Mutex
	dpy *C.Display
}

func newPlatformInjector() KeyInjector {
	dpy := C.pc_open_display()
	return &linuxKeyInjector{dpy: dpy}
}

func (l *linuxKeyInjector) Status() (bool, string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.dpy == nil {
		return false, "No se detectó servidor gráfico X11"
	}
	return true, "Linux X11 listo (LibreOffice, Chrome, Canva, PDF)"
}

func (l *linuxKeyInjector) Send(action string) error {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.dpy == nil {
		return fmt.Errorf("X11 no disponible")
	}

	var keysym C.ulong
	switch action {
	case "next":
		keysym = C.XK_Right
	case "prev":
		keysym = C.XK_Left
	case "black":
		keysym = C.XK_b
	case "start":
		keysym = C.XK_F5
	default:
		return fmt.Errorf("acción desconocida: %s", action)
	}

	if C.pc_send_key(l.dpy, keysym) == 0 {
		return fmt.Errorf("no se pudo simular tecla %s", action)
	}
	return nil
}

func (l *linuxKeyInjector) Close() {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.dpy != nil {
		C.XCloseDisplay(l.dpy)
		l.dpy = nil
	}
}
