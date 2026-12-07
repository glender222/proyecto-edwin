//go:build linux

package main

/*
#cgo pkg-config: gtk+-3.0
#include <gtk/gtk.h>
#include <stdlib.h>

extern void goLinuxDrawQR(cairo_t *cr, int width, int height);
extern int goLinuxTick(void);
extern void goLinuxNewRoomClicked(void);

static gboolean on_draw_cb(GtkWidget *widget, cairo_t *cr, gpointer data) {
  int w = gtk_widget_get_allocated_width(widget);
  int h = gtk_widget_get_allocated_height(widget);
  goLinuxDrawQR(cr, w, h);
  return FALSE;
}

static gboolean on_tick_cb(gpointer data) {
  return goLinuxTick() ? TRUE : FALSE;
}

static void on_new_room_cb(GtkButton *btn, gpointer data) {
  goLinuxNewRoomClicked();
}

static void on_destroy_cb(GtkWidget *w, gpointer data) {
  gtk_main_quit();
}

static void pc_launch_gtk(GtkWidget **out_area, GtkWidget **out_status, GtkWidget **out_footer) {
  gtk_init(NULL, NULL);

  GtkCssProvider *css = gtk_css_provider_new();
  gtk_css_provider_load_from_data(css,
    "window { background-color: #F7F6F2; color: #141413; }"
    ".pc-title { font-size: 20px; font-weight: 700; color: #141413; }"
    ".pc-sub { font-size: 13px; color: #6B6963; }"
    ".pc-pill-wait { background: #FEF3C7; color: #92400E; border-radius: 999px; padding: 6px 14px; font-weight: 600; font-size: 13px; }"
    ".pc-pill-ok { background: #DCFCE7; color: #15803D; border-radius: 999px; padding: 6px 14px; font-weight: 600; font-size: 13px; }"
    ".pc-pill-err { background: #FEE2E2; color: #991B1B; border-radius: 999px; padding: 6px 14px; font-weight: 600; font-size: 13px; }"
    ".pc-card { background: #FFFFFF; border: 1px solid #E5E3DC; border-radius: 16px; padding: 14px; }"
    ".pc-btn { background: #FFFFFF; color: #141413; border: 1px solid #D6D3CB; border-radius: 10px; padding: 8px 16px; font-weight: 600; }",
    -1, NULL);
  gtk_style_context_add_provider_for_screen(gdk_screen_get_default(), GTK_STYLE_PROVIDER(css), GTK_STYLE_PROVIDER_PRIORITY_APPLICATION);

  GtkWidget *win = gtk_window_new(GTK_WINDOW_TOPLEVEL);
  gtk_window_set_title(GTK_WINDOW(win), "PresentaControl");
  gtk_window_set_default_size(GTK_WINDOW(win), 410, 540);
  gtk_window_set_resizable(GTK_WINDOW(win), FALSE);
  gtk_window_set_position(GTK_WINDOW(win), GTK_WIN_POS_CENTER);
  g_signal_connect(win, "destroy", G_CALLBACK(on_destroy_cb), NULL);

  GtkWidget *vbox = gtk_box_new(GTK_ORIENTATION_VERTICAL, 12);
  gtk_container_set_border_width(GTK_CONTAINER(vbox), 24);
  gtk_container_add(GTK_CONTAINER(win), vbox);

  GtkWidget *title = gtk_label_new("PresentaControl");
  gtk_style_context_add_class(gtk_widget_get_style_context(title), "pc-title");
  gtk_box_pack_start(GTK_BOX(vbox), title, FALSE, FALSE, 0);

  GtkWidget *sub = gtk_label_new("Escanea el QR con tu celular, minimiza esta ventana\ny abre tu presentación en pantalla completa.");
  gtk_label_set_justify(GTK_LABEL(sub), GTK_JUSTIFY_CENTER);
  gtk_style_context_add_class(gtk_widget_get_style_context(sub), "pc-sub");
  gtk_box_pack_start(GTK_BOX(vbox), sub, FALSE, FALSE, 0);

  GtkWidget *status = gtk_label_new("Conectando con servidor...");
  gtk_widget_set_halign(status, GTK_ALIGN_CENTER);
  gtk_style_context_add_class(gtk_widget_get_style_context(status), "pc-pill-wait");
  gtk_box_pack_start(GTK_BOX(vbox), status, FALSE, FALSE, 4);

  GtkWidget *card = gtk_box_new(GTK_ORIENTATION_VERTICAL, 0);
  gtk_widget_set_halign(card, GTK_ALIGN_CENTER);
  gtk_style_context_add_class(gtk_widget_get_style_context(card), "pc-card");
  gtk_box_pack_start(GTK_BOX(vbox), card, FALSE, FALSE, 4);

  GtkWidget *area = gtk_drawing_area_new();
  gtk_widget_set_size_request(area, 240, 240);
  g_signal_connect(area, "draw", G_CALLBACK(on_draw_cb), NULL);
  gtk_container_add(GTK_CONTAINER(card), area);

  GtkWidget *footer = gtk_label_new("Generando sala...");
  gtk_style_context_add_class(gtk_widget_get_style_context(footer), "pc-sub");
  gtk_box_pack_start(GTK_BOX(vbox), footer, FALSE, FALSE, 2);

  GtkWidget *btn = gtk_button_new_with_label("Generar nuevo código QR");
  gtk_widget_set_halign(btn, GTK_ALIGN_CENTER);
  gtk_style_context_add_class(gtk_widget_get_style_context(btn), "pc-btn");
  g_signal_connect(btn, "clicked", G_CALLBACK(on_new_room_cb), NULL);
  gtk_box_pack_start(GTK_BOX(vbox), btn, FALSE, FALSE, 4);

  *out_area = area;
  *out_status = status;
  *out_footer = footer;

  g_timeout_add(80, on_tick_cb, NULL);
  gtk_widget_show_all(win);
  gtk_main();
}

static void pc_set_label_text(GtkWidget *lbl, const char *text) {
  gtk_label_set_text(GTK_LABEL(lbl), text);
}

static void pc_set_label_style(GtkWidget *lbl, const char *text, const char *add_cls) {
  gtk_label_set_text(GTK_LABEL(lbl), text);
  GtkStyleContext *ctx = gtk_widget_get_style_context(lbl);
  gtk_style_context_remove_class(ctx, "pc-pill-wait");
  gtk_style_context_remove_class(ctx, "pc-pill-ok");
  gtk_style_context_remove_class(ctx, "pc-pill-err");
  if (add_cls) {
    gtk_style_context_add_class(ctx, add_cls);
  }
}
*/
import "C"

import (
	"fmt"
	"runtime"
	"sync/atomic"
	"unsafe"
)

var (
	linuxCtrl       *AppController
	linuxDirty      atomic.Bool
	linuxArea       *C.GtkWidget
	linuxStatusLbl  *C.GtkWidget
	linuxFooterLbl  *C.GtkWidget
	linuxRunning    atomic.Bool
)

//export goLinuxDrawQR
func goLinuxDrawQR(cr *C.cairo_t, width, height C.int) {
	C.cairo_set_source_rgb(cr, 1, 1, 1)
	C.cairo_rectangle(cr, 0, 0, C.double(width), C.double(height))
	C.cairo_fill(cr)

	if linuxCtrl == nil {
		return
	}
	snap := linuxCtrl.Snapshot()
	if len(snap.QrBitmap) == 0 {
		return
	}

	n := len(snap.QrBitmap)
	minDim := int(width)
	if int(height) < minDim {
		minDim = int(height)
	}
	cell := float64(minDim) / float64(n)
	offsetX := (float64(width) - cell*float64(n)) / 2
	offsetY := (float64(height) - cell*float64(n)) / 2

	C.cairo_set_source_rgb(cr, 0.08, 0.08, 0.075)
	for y, row := range snap.QrBitmap {
		for x, on := range row {
			if on {
				C.cairo_rectangle(
					cr,
					C.double(offsetX+float64(x)*cell),
					C.double(offsetY+float64(y)*cell),
					C.double(cell+0.35),
					C.double(cell+0.35),
				)
				C.cairo_fill(cr)
			}
		}
	}
}

//export goLinuxTick
func goLinuxTick() C.int {
	if !linuxRunning.Load() {
		return 0
	}
	if !linuxDirty.Swap(false) || linuxCtrl == nil {
		return 1
	}

	snap := linuxCtrl.Snapshot()
	statusTxt := "Esperando celular..."
	cls := "pc-pill-wait"
	if snap.ErrorMsg != "" && !snap.Connected {
		statusTxt = snap.ErrorMsg
		cls = "pc-pill-err"
	} else if snap.Connected && snap.RemoteCount > 0 {
		statusTxt = fmt.Sprintf("Celular conectado (%d)", snap.RemoteCount)
		cls = "pc-pill-ok"
	} else if !snap.Connected {
		statusTxt = "Conectando con servidor..."
	}

	cTxt := C.CString(statusTxt)
	cCls := C.CString(cls)
	C.pc_set_label_style(linuxStatusLbl, cTxt, cCls)
	C.free(unsafe.Pointer(cTxt))
	C.free(unsafe.Pointer(cCls))

	footerTxt := "Generando sala..."
	if snap.Room != "" {
		footerTxt = fmt.Sprintf("Sala %s", snap.Room)
		if snap.LastAction != "" {
			footerTxt = fmt.Sprintf("Sala %s  ·  Último: %s", snap.Room, snap.LastAction)
		}
	}
	cFoot := C.CString(footerTxt)
	C.pc_set_label_text(linuxFooterLbl, cFoot)
	C.free(unsafe.Pointer(cFoot))

	C.gtk_widget_queue_draw(linuxArea)
	return 1
}

//export goLinuxNewRoomClicked
func goLinuxNewRoomClicked() {
	if linuxCtrl != nil {
		linuxCtrl.RequestNewRoom()
	}
}

func runNativeUI(serverURL string, injector KeyInjector) {
	runtime.LockOSThread()
	linuxRunning.Store(true)

	linuxCtrl = NewAppController(serverURL, injector, func() {
		linuxDirty.Store(true)
	})
	linuxCtrl.Start()

	C.pc_launch_gtk(&linuxArea, &linuxStatusLbl, &linuxFooterLbl)

	linuxRunning.Store(false)
	linuxCtrl.Stop()
}
