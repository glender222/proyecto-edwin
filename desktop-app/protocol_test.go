package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

type fakeInjector struct {
	mu      sync.Mutex
	actions []string
}

func (f *fakeInjector) Send(action string) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.actions = append(f.actions, action)
	return nil
}

func (f *fakeInjector) Status() (bool, string) {
	return true, "fake"
}

func (f *fakeInjector) Close() {}

func TestCreateRoomAndForwardCommands(t *testing.T) {
	upgrader := websocket.Upgrader{}
	var mux http.ServeMux

	mux.HandleFunc("/api/rooms", func(w http.ResponseWriter, r *http.Request) {
		wsURL := "ws://" + r.Host + "/ws"
		resp := CreateRoomResponse{
			Payload: QrPayload{
				V:     1,
				Ws:    wsURL,
				Room:  "ABCD",
				Token: "123456",
			},
			State: ServerState{Room: "ABCD", Token: "123456"},
		}
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(resp)
	})

	mux.HandleFunc("/ws", func(w http.ResponseWriter, r *http.Request) {
		conn, err := upgrader.Upgrade(w, r, nil)
		if err != nil {
			return
		}
		defer conn.Close()

		var join WsMessage
		if err := conn.ReadJSON(&join); err != nil {
			return
		}
		if join.Room != "ABCD" || join.Token != "123456" {
			return
		}
		_ = conn.WriteJSON(WsMessage{Type: "joined", Room: "ABCD"})
		_ = conn.WriteJSON(WsMessage{Type: "state", RemoteCount: 1})
		_ = conn.WriteJSON(WsMessage{Type: "command", Action: "next"})
		_ = conn.WriteJSON(WsMessage{Type: "command", Action: "prev"})
		time.Sleep(150 * time.Millisecond)
	})

	srv := httptest.NewServer(&mux)
	defer srv.Close()

	inj := &fakeInjector{}
	ctrl := NewAppController(srv.URL, inj, nil)
	ctrl.Start()
	defer ctrl.Stop()

	deadline := time.Now().Add(2 * time.Second)
	for time.Now().Before(deadline) {
		snap := ctrl.Snapshot()
		if snap.Connected && snap.RemoteCount == 1 && strings.Contains(snap.LastAction, "Atrás") {
			break
		}
		time.Sleep(25 * time.Millisecond)
	}

	snap := ctrl.Snapshot()
	if !snap.Connected {
		t.Fatalf("expected controller to connect")
	}
	if len(snap.QrBitmap) == 0 {
		t.Fatalf("expected non-empty QR bitmap")
	}
	if snap.Room != "ABCD" {
		t.Fatalf("expected room ABCD, got %s", snap.Room)
	}

	inj.mu.Lock()
	defer inj.mu.Unlock()
	if len(inj.actions) != 2 || inj.actions[0] != "next" || inj.actions[1] != "prev" {
		t.Fatalf("unexpected actions: %v", inj.actions)
	}
}
