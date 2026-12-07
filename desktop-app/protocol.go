package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"
	qrcode "github.com/skip2/go-qrcode"
)

type QrPayload struct {
	V     int    `json:"v"`
	Ws    string `json:"ws"`
	Room  string `json:"room"`
	Token string `json:"token"`
}

type ServerState struct {
	Room        string `json:"room"`
	Token       string `json:"token"`
	RemoteCount int    `json:"remoteCount"`
	AgentCount  int    `json:"agentCount"`
}

type CreateRoomResponse struct {
	Payload QrPayload   `json:"payload"`
	State   ServerState `json:"state"`
}

type WsMessage struct {
	Type        string `json:"type"`
	Role        string `json:"role,omitempty"`
	Room        string `json:"room,omitempty"`
	Token       string `json:"token,omitempty"`
	Action      string `json:"action,omitempty"`
	Code        string `json:"code,omitempty"`
	Message     string `json:"message,omitempty"`
	RemoteCount int    `json:"remoteCount,omitempty"`
}

type AppSnapshot struct {
	ServerURL     string
	Room          string
	Token         string
	QrBitmap      [][]bool
	Connected     bool
	Connecting    bool
	RemoteCount   int
	InjectorReady bool
	InjectorNote  string
	LastAction    string
	ErrorMsg      string
}

type KeyInjector interface {
	Send(action string) error
	Status() (bool, string)
	Close()
}

type AppController struct {
	serverURL string
	injector  KeyInjector
	httpCli   *http.Client
	onChange  func()

	mu       sync.Mutex
	snapshot AppSnapshot
	stopCh   chan struct{}
	resetCh  chan struct{}
}

func NewAppController(serverURL string, injector KeyInjector, onChange func()) *AppController {
	ready, note := injector.Status()
	normalized := strings.TrimRight(strings.TrimSpace(serverURL), "/")
	return &AppController{
		serverURL: normalized,
		injector:  injector,
		httpCli:   &http.Client{Timeout: 8 * time.Second},
		onChange:  onChange,
		snapshot: AppSnapshot{
			ServerURL:     normalized,
			Connecting:    true,
			InjectorReady: ready,
			InjectorNote:  note,
		},
		stopCh:  make(chan struct{}),
		resetCh: make(chan struct{}, 1),
	}
}

func (c *AppController) Snapshot() AppSnapshot {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.snapshot
}

func (c *AppController) notify() {
	if c.onChange != nil {
		c.onChange()
	}
}

func (c *AppController) Start() {
	go c.loop()
}

func (c *AppController) Stop() {
	close(c.stopCh)
	c.injector.Close()
}

func (c *AppController) RequestNewRoom() {
	select {
	case c.resetCh <- struct{}{}:
	default:
	}
}

func createRoom(cli *http.Client, serverURL string) (*CreateRoomResponse, [][]bool, error) {
	req, err := http.NewRequest(http.MethodPost, serverURL+"/api/rooms", bytes.NewReader(nil))
	if err != nil {
		return nil, nil, err
	}
	resp, err := cli.Do(req)
	if err != nil {
		return nil, nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, nil, fmt.Errorf("servidor respondió HTTP %d", resp.StatusCode)
	}

	var parsed CreateRoomResponse
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil {
		return nil, nil, err
	}

	rawQR, err := json.Marshal(parsed.Payload)
	if err != nil {
		return nil, nil, err
	}
	qr, err := qrcode.New(string(rawQR), qrcode.Medium)
	if err != nil {
		return nil, nil, err
	}
	return &parsed, qr.Bitmap(), nil
}

func (c *AppController) loop() {
	for {
		select {
		case <-c.stopCh:
			return
		default:
		}

		c.mu.Lock()
		c.snapshot.Connecting = true
		c.snapshot.Connected = false
		c.snapshot.ErrorMsg = ""
		c.mu.Unlock()
		c.notify()

		roomResp, bitmap, err := createRoom(c.httpCli, c.serverURL)
		if err != nil {
			c.mu.Lock()
			c.snapshot.Connecting = false
			c.snapshot.ErrorMsg = "Sin conexión con el servidor. Reintentando..."
			c.mu.Unlock()
			c.notify()
			if !c.waitRetry(2 * time.Second) {
				return
			}
			continue
		}

		c.mu.Lock()
		c.snapshot.Room = roomResp.Payload.Room
		c.snapshot.Token = roomResp.Payload.Token
		c.snapshot.QrBitmap = bitmap
		c.snapshot.RemoteCount = 0
		c.snapshot.LastAction = ""
		c.mu.Unlock()
		c.notify()

		c.runSession(roomResp.Payload)
	}
}

func (c *AppController) waitRetry(delay time.Duration) bool {
	timer := time.NewTimer(delay)
	defer timer.Stop()
	select {
	case <-c.stopCh:
		return false
	case <-c.resetCh:
		return true
	case <-timer.C:
		return true
	}
}

func (c *AppController) runSession(payload QrPayload) {
	wsURL := payload.Ws
	if _, err := url.Parse(wsURL); err != nil {
		return
	}

	for {
		select {
		case <-c.stopCh:
			return
		case <-c.resetCh:
			return
		default:
		}

		conn, _, err := websocket.DefaultDialer.Dial(wsURL, nil)
		if err != nil {
			c.mu.Lock()
			c.snapshot.Connected = false
			c.snapshot.Connecting = true
			c.snapshot.ErrorMsg = "Reconectando..."
			c.mu.Unlock()
			c.notify()
			if !c.waitRetry(2 * time.Second) {
				return
			}
			continue
		}

		err = conn.WriteJSON(WsMessage{
			Type:  "join",
			Role:  "agent",
			Room:  payload.Room,
			Token: payload.Token,
		})
		if err != nil {
			conn.Close()
			if !c.waitRetry(2 * time.Second) {
				return
			}
			continue
		}

		sessionClosed := make(chan struct{})
		roomExpired := false

		go func() {
			ticker := time.NewTicker(15 * time.Second)
			defer ticker.Stop()
			for {
				select {
				case <-ticker.C:
					_ = conn.WriteJSON(WsMessage{Type: "ping"})
				case <-sessionClosed:
					return
				case <-c.stopCh:
					_ = conn.Close()
					return
				case <-c.resetCh:
					roomExpired = true
					_ = conn.Close()
					return
				}
			}
		}()

		for {
			var msg WsMessage
			if err := conn.ReadJSON(&msg); err != nil {
				break
			}

			switch msg.Type {
			case "joined":
				c.mu.Lock()
				c.snapshot.Connected = true
				c.snapshot.Connecting = false
				c.snapshot.ErrorMsg = ""
				c.mu.Unlock()
				c.notify()
			case "state":
				c.mu.Lock()
				c.snapshot.RemoteCount = msg.RemoteCount
				c.mu.Unlock()
				c.notify()
			case "command":
				actionLabel := formatActionLabel(msg.Action)
				if sendErr := c.injector.Send(msg.Action); sendErr != nil {
					c.mu.Lock()
					c.snapshot.ErrorMsg = sendErr.Error()
					c.mu.Unlock()
				} else {
					c.mu.Lock()
					c.snapshot.LastAction = actionLabel
					c.snapshot.ErrorMsg = ""
					c.mu.Unlock()
				}
				c.notify()
			case "error":
				if msg.Code == "AUTH_FAILED" || msg.Code == "ROOM_NOT_FOUND" {
					roomExpired = true
					_ = conn.Close()
				}
			}
		}

		close(sessionClosed)
		_ = conn.Close()

		if roomExpired {
			return
		}

		c.mu.Lock()
		c.snapshot.Connected = false
		c.snapshot.Connecting = true
		c.mu.Unlock()
		c.notify()

		if !c.waitRetry(2 * time.Second) {
			return
		}
	}
}

func formatActionLabel(action string) string {
	switch action {
	case "next":
		return "Siguiente (→)"
	case "prev":
		return "Atrás (←)"
	case "black":
		return "Pantalla negra (B)"
	case "start":
		return "Iniciar (F5)"
	default:
		return action
	}
}
