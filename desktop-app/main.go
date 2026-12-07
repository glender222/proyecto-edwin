package main

import (
	"flag"
	"os"
)

var defaultServerURL = "http://20.25.246.153"

func resolveServerURL(flagValue string) string {
	if flagValue != "" {
		return flagValue
	}
	if env := os.Getenv("PRESENTACONTROL_URL"); env != "" {
		return env
	}
	return defaultServerURL
}

func main() {
	serverFlag := flag.String("server", "", "URL del servidor PresentaControl")
	flag.Parse()

	serverURL := resolveServerURL(*serverFlag)
	injector := newPlatformInjector()

	runNativeUI(serverURL, injector)
}
