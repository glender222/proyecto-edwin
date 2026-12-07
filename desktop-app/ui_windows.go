//go:build windows

package main

import (
	"fmt"
	"runtime"
	"syscall"
	"unsafe"
)

const (
	wsOverlapped    = 0x00000000
	wsCaption       = 0x00C00000
	wsSysMenu       = 0x00080000
	wsMinimizeBox   = 0x00020000
	wsVisible       = 0x10000000
	wsChild         = 0x40000000
	wsTabStop       = 0x00010000
	bsPushButton    = 0x00000000
	swShow          = 5
	wmCreate        = 0x0001
	wmDestroy       = 0x0002
	wmPaint         = 0x000F
	wmCommand       = 0x0111
	wmSetFont       = 0x0030
	wmAppRefresh    = 0x8001
	dtCenter        = 0x00000001
	dtVCenter       = 0x00000004
	dtSingleLine    = 0x00000020
	dtWorldBreak    = 0x00000010
	transparentMode = 1
	fwNormal        = 400
	fwSemiBold      = 600
	fwBold          = 700
	defaultCharset  = 1
	btnNewRoomID    = 101
	cwUseDefault    = 0x80000000
	logPixelsX      = 88
)

var (
	uiUser32             = syscall.NewLazyDLL("user32.dll")
	uiGdi32              = syscall.NewLazyDLL("gdi32.dll")
	uiKernel32           = syscall.NewLazyDLL("kernel32.dll")
	procGetModuleHandleW = uiKernel32.NewProc("GetModuleHandleW")
	procSetDPIAware      = uiUser32.NewProc("SetProcessDPIAware")
	procRegisterClassExW = uiUser32.NewProc("RegisterClassExW")
	procCreateWindowExW  = uiUser32.NewProc("CreateWindowExW")
	procDefWindowProcW   = uiUser32.NewProc("DefWindowProcW")
	procShowWindow       = uiUser32.NewProc("ShowWindow")
	procUpdateWindow     = uiUser32.NewProc("UpdateWindow")
	procGetMessageW      = uiUser32.NewProc("GetMessageW")
	procTranslateMessage = uiUser32.NewProc("TranslateMessage")
	procDispatchMessageW = uiUser32.NewProc("DispatchMessageW")
	procPostQuitMessage  = uiUser32.NewProc("PostQuitMessage")
	procPostMessageW     = uiUser32.NewProc("PostMessageW")
	procInvalidateRect   = uiUser32.NewProc("InvalidateRect")
	procBeginPaint       = uiUser32.NewProc("BeginPaint")
	procEndPaint         = uiUser32.NewProc("EndPaint")
	procFillRect         = uiUser32.NewProc("FillRect")
	procDrawTextW        = uiUser32.NewProc("DrawTextW")
	procSendMessageW     = uiUser32.NewProc("SendMessageW")
	procGetDC            = uiUser32.NewProc("GetDC")
	procReleaseDC        = uiUser32.NewProc("ReleaseDC")
	procCreateSolidBrush = uiGdi32.NewProc("CreateSolidBrush")
	procCreatePen        = uiGdi32.NewProc("CreatePen")
	procRoundRect        = uiGdi32.NewProc("RoundRect")
	procCreateFontW      = uiGdi32.NewProc("CreateFontW")
	procSelectObject     = uiGdi32.NewProc("SelectObject")
	procDeleteObject     = uiGdi32.NewProc("DeleteObject")
	procSetBkMode        = uiGdi32.NewProc("SetBkMode")
	procSetTextColor     = uiGdi32.NewProc("SetTextColor")
	procGetDeviceCaps    = uiGdi32.NewProc("GetDeviceCaps")
)

type wndClassExW struct {
	cbSize        uint32
	style         uint32
	lpfnWndProc   uintptr
	cbClsExtra    int32
	cbWndExtra    int32
	hInstance     uintptr
	hIcon         uintptr
	hCursor       uintptr
	hbrBackground uintptr
	lpszMenuName  *uint16
	lpszClassName *uint16
	hIconSm       uintptr
}

type rect struct {
	left, top, right, bottom int32
}

type point struct {
	x, y int32
}

type msg struct {
	hwnd    uintptr
	message uint32
	wParam  uintptr
	lParam  uintptr
	time    uint32
	pt      point
}

type paintStruct struct {
	hdc         uintptr
	fErase      int32
	rcPaint     rect
	fRestore    int32
	fIncUpdate  int32
	rgbReserved [32]byte
}

func rgb(r, g, b uint32) uintptr {
	return uintptr(r | (g << 8) | (b << 16))
}

func strPtr(s string) *uint16 {
	p, _ := syscall.UTF16PtrFromString(s)
	return p
}

func createFont(height, weight int32) uintptr {
	h, _, _ := procCreateFontW.Call(
		uintptr(uint32(height)), 0, 0, 0,
		uintptr(weight), 0, 0, 0,
		defaultCharset, 0, 0, 5, 0,
		uintptr(unsafe.Pointer(strPtr("Segoe UI"))),
	)
	return h
}

func runNativeUI(serverURL string, injector KeyInjector) {
	runtime.LockOSThread()
	_, _, _ = procSetDPIAware.Call()

	dpi := int32(96)
	screenDC, _, _ := procGetDC.Call(0)
	if screenDC != 0 {
		d, _, _ := procGetDeviceCaps.Call(screenDC, logPixelsX)
		if d > 0 {
			dpi = int32(d)
		}
		procReleaseDC.Call(0, screenDC)
	}
	sc := func(v int32) int32 {
		return (v * dpi) / 96
	}

	var mainHwnd uintptr
	controller := NewAppController(serverURL, injector, func() {
		if mainHwnd != 0 {
			procPostMessageW.Call(mainHwnd, wmAppRefresh, 0, 0)
		}
	})

	hInst, _, _ := procGetModuleHandleW.Call(0)
	className := strPtr("PresentaControlWindow")

	titleFont := createFont(-sc(22), fwBold)
	subFont := createFont(-sc(13), fwNormal)
	badgeFont := createFont(-sc(13), fwSemiBold)
	btnFont := createFont(-sc(13), fwSemiBold)
	defer procDeleteObject.Call(titleFont)
	defer procDeleteObject.Call(subFont)
	defer procDeleteObject.Call(badgeFont)
	defer procDeleteObject.Call(btnFont)

	wndProc := syscall.NewCallback(func(hwnd uintptr, uMsg uint32, wParam, lParam uintptr) uintptr {
		switch uMsg {
		case wmCreate:
			btn, _, _ := procCreateWindowExW.Call(
				0,
				uintptr(unsafe.Pointer(strPtr("BUTTON"))),
				uintptr(unsafe.Pointer(strPtr("Generar nuevo código QR"))),
				wsTabStop|wsVisible|wsChild|bsPushButton,
				uintptr(sc(110)), uintptr(sc(472)), uintptr(sc(200)), uintptr(sc(34)),
				hwnd, btnNewRoomID, hInst, 0,
			)
			if btn != 0 {
				procSendMessageW.Call(btn, wmSetFont, btnFont, 1)
			}
			return 0
		case wmCommand:
			if uint16(wParam&0xFFFF) == btnNewRoomID {
				controller.RequestNewRoom()
			}
			return 0
		case wmAppRefresh:
			procInvalidateRect.Call(hwnd, 0, 1)
			return 0
		case wmPaint:
			var ps paintStruct
			hdc, _, _ := procBeginPaint.Call(hwnd, uintptr(unsafe.Pointer(&ps)))
			snap := controller.Snapshot()

			bgBrush, _, _ := procCreateSolidBrush.Call(rgb(247, 246, 242))
			fullRect := rect{0, 0, sc(420), sc(560)}
			procFillRect.Call(hdc, uintptr(unsafe.Pointer(&fullRect)), bgBrush)
			procDeleteObject.Call(bgBrush)

			procSetBkMode.Call(hdc, transparentMode)

			// Title
			procSelectObject.Call(hdc, titleFont)
			procSetTextColor.Call(hdc, rgb(20, 20, 19))
			titleRect := rect{sc(24), sc(22), sc(396), sc(54)}
			tStr := syscall.StringToUTF16("PresentaControl")
			procDrawTextW.Call(hdc, uintptr(unsafe.Pointer(&tStr[0])), ^uintptr(0), uintptr(unsafe.Pointer(&titleRect)), dtCenter|dtSingleLine)

			// Subtitle
			procSelectObject.Call(hdc, subFont)
			procSetTextColor.Call(hdc, rgb(107, 105, 99))
			subRect := rect{sc(28), sc(54), sc(392), sc(92)}
			sStr := syscall.StringToUTF16("Escanea el QR con tu celular, minimiza esta ventana y abre PowerPoint, Canva o PDF.")
			procDrawTextW.Call(hdc, uintptr(unsafe.Pointer(&sStr[0])), ^uintptr(0), uintptr(unsafe.Pointer(&subRect)), dtCenter|dtWorldBreak)

			// Status pill
			pillBg := rgb(254, 243, 199)
			pillFg := rgb(146, 64, 14)
			statusTxt := "Esperando celular..."
			if snap.ErrorMsg != "" && !snap.Connected {
				pillBg = rgb(254, 226, 226)
				pillFg = rgb(153, 27, 27)
				statusTxt = snap.ErrorMsg
			} else if snap.Connected && snap.RemoteCount > 0 {
				pillBg = rgb(220, 252, 231)
				pillFg = rgb(21, 128, 61)
				statusTxt = fmt.Sprintf("Celular conectado (%d)", snap.RemoteCount)
			} else if !snap.Connected {
				statusTxt = "Conectando con servidor..."
			}

			pillBrush, _, _ := procCreateSolidBrush.Call(pillBg)
			pillPen, _, _ := procCreatePen.Call(0, 1, pillBg)
			oldBrush, _, _ := procSelectObject.Call(hdc, pillBrush)
			oldPen, _, _ := procSelectObject.Call(hdc, pillPen)
			procRoundRect.Call(hdc, uintptr(sc(75)), uintptr(sc(104)), uintptr(sc(345)), uintptr(sc(136)), uintptr(sc(16)), uintptr(sc(16)))
			procSelectObject.Call(hdc, oldBrush)
			procSelectObject.Call(hdc, oldPen)
			procDeleteObject.Call(pillBrush)
			procDeleteObject.Call(pillPen)

			procSelectObject.Call(hdc, badgeFont)
			procSetTextColor.Call(hdc, pillFg)
			pillTextRect := rect{sc(75), sc(104), sc(345), sc(136)}
			stUTF16 := syscall.StringToUTF16(statusTxt)
			procDrawTextW.Call(hdc, uintptr(unsafe.Pointer(&stUTF16[0])), ^uintptr(0), uintptr(unsafe.Pointer(&pillTextRect)), dtCenter|dtVCenter|dtSingleLine)

			// White QR card
			cardBrush, _, _ := procCreateSolidBrush.Call(rgb(255, 255, 255))
			cardPen, _, _ := procCreatePen.Call(0, 1, rgb(229, 227, 220))
			oldB, _, _ := procSelectObject.Call(hdc, cardBrush)
			oldP, _, _ := procSelectObject.Call(hdc, cardPen)
			procRoundRect.Call(hdc, uintptr(sc(70)), uintptr(sc(152)), uintptr(sc(350)), uintptr(sc(432)), uintptr(sc(18)), uintptr(sc(18)))
			procSelectObject.Call(hdc, oldB)
			procSelectObject.Call(hdc, oldP)
			procDeleteObject.Call(cardBrush)
			procDeleteObject.Call(cardPen)

			// Draw QR modules
			if len(snap.QrBitmap) > 0 {
				n := len(snap.QrBitmap)
				area := sc(248)
				cell := area / int32(n)
				if cell < 2 {
					cell = 2
				}
				totalSize := cell * int32(n)
				startX := sc(210) - totalSize/2
				startY := sc(292) - totalSize/2
				darkBrush, _, _ := procCreateSolidBrush.Call(rgb(20, 20, 19))
				for y, row := range snap.QrBitmap {
					for x, on := range row {
						if on {
							r := rect{
								startX + int32(x)*cell,
								startY + int32(y)*cell,
								startX + int32(x+1)*cell,
								startY + int32(y+1)*cell,
							}
							procFillRect.Call(hdc, uintptr(unsafe.Pointer(&r)), darkBrush)
						}
					}
				}
				procDeleteObject.Call(darkBrush)
			}

			// Footer room / last action
			procSelectObject.Call(hdc, subFont)
			procSetTextColor.Call(hdc, rgb(107, 105, 99))
			footerTxt := "Generando sala..."
			if snap.Room != "" {
				footerTxt = fmt.Sprintf("Sala %s", snap.Room)
				if snap.LastAction != "" {
					footerTxt = fmt.Sprintf("Sala %s  ·  Último: %s", snap.Room, snap.LastAction)
				}
			}
			footerRect := rect{sc(24), sc(442), sc(396), sc(466)}
			fUTF16 := syscall.StringToUTF16(footerTxt)
			procDrawTextW.Call(hdc, uintptr(unsafe.Pointer(&fUTF16[0])), ^uintptr(0), uintptr(unsafe.Pointer(&footerRect)), dtCenter|dtSingleLine)

			procEndPaint.Call(hwnd, uintptr(unsafe.Pointer(&ps)))
			return 0
		case wmDestroy:
			controller.Stop()
			procPostQuitMessage.Call(0)
			return 0
		}
		ret, _, _ := procDefWindowProcW.Call(hwnd, uintptr(uMsg), wParam, lParam)
		return ret
	})

	wc := wndClassExW{
		cbSize:        uint32(unsafe.Sizeof(wndClassExW{})),
		lpfnWndProc:   wndProc,
		hInstance:     hInst,
		lpszClassName: className,
	}
	procRegisterClassExW.Call(uintptr(unsafe.Pointer(&wc)))

	style := uintptr(wsOverlapped | wsCaption | wsSysMenu | wsMinimizeBox)
	mainHwnd, _, _ = procCreateWindowExW.Call(
		0,
		uintptr(unsafe.Pointer(className)),
		uintptr(unsafe.Pointer(strPtr("PresentaControl"))),
		style,
		cwUseDefault, cwUseDefault,
		uintptr(sc(436)), uintptr(sc(566)),
		0, 0, hInst, 0,
	)

	procShowWindow.Call(mainHwnd, swShow)
	procUpdateWindow.Call(mainHwnd)
	controller.Start()

	var m msg
	for {
		ret, _, _ := procGetMessageW.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0)
		if int32(ret) <= 0 {
			break
		}
		procTranslateMessage.Call(uintptr(unsafe.Pointer(&m)))
		procDispatchMessageW.Call(uintptr(unsafe.Pointer(&m)))
	}
}
