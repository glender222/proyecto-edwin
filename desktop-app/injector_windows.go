//go:build windows

package main

import (
	"fmt"
	"syscall"
)

const (
	vkLeft          = 0x25
	vkRight         = 0x27
	vkB             = 0x42
	vkF5            = 0x74
	keyEventExtKey  = 0x0001
	keyEventKeyUp   = 0x0002
)

var (
	winUser32        = syscall.NewLazyDLL("user32.dll")
	procKeybdEvent   = winUser32.NewProc("keybd_event")
	procMapVirtKeyW  = winUser32.NewProc("MapVirtualKeyW")
)

type windowsKeyInjector struct{}

func newPlatformInjector() KeyInjector {
	return &windowsKeyInjector{}
}

func (w *windowsKeyInjector) Status() (bool, string) {
	return true, "Windows listo (PowerPoint, Canva, PDF)"
}

func (w *windowsKeyInjector) Send(action string) error {
	switch action {
	case "next":
		tapWindowsKey(vkRight, true)
	case "prev":
		tapWindowsKey(vkLeft, true)
	case "black":
		tapWindowsKey(vkB, false)
	case "start":
		tapWindowsKey(vkF5, false)
	default:
		return fmt.Errorf("acción desconocida: %s", action)
	}
	return nil
}

func (w *windowsKeyInjector) Close() {}

func tapWindowsKey(vk uintptr, extended bool) {
	scan, _, _ := procMapVirtKeyW.Call(vk, 0)
	var downFlags uintptr
	var upFlags uintptr = keyEventKeyUp
	if extended {
		downFlags |= keyEventExtKey
		upFlags |= keyEventExtKey
	}
	procKeybdEvent.Call(vk, scan, downFlags, 0)
	procKeybdEvent.Call(vk, scan, upFlags, 0)
}
