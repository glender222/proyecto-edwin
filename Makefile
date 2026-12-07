SHELL := /usr/bin/env bash
ENV_CMD := source scripts/env.sh

.PHONY: doctor emulator receiver desktop-build desktop-test run web linux test test-all analyze format apk clean

doctor:
	@./scripts/doctor.sh

emulator:
	@$(ENV_CMD) && flutter emulators --launch Pixel_7

receiver:
	@./scripts/run-receiver.sh

desktop-test:
	@cd desktop-app && PATH="$$HOME/.local/go/bin:$$PATH" go test ./...

desktop-build:
	@mkdir -p laptop-receiver/downloads
	@cd desktop-app && PATH="$$HOME/.local/go/bin:$$PATH" CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -ldflags="-s -w -H=windowsgui -X main.defaultServerURL=http://20.25.246.153" -o ../laptop-receiver/downloads/PresentaControl.exe .
	@cd desktop-app && PATH="$$HOME/.local/go/bin:$$PATH" CGO_ENABLED=1 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w -X main.defaultServerURL=http://20.25.246.153" -o ../laptop-receiver/downloads/PresentaControl-linux .

run:
	@./scripts/run-android.sh

web:
	@./scripts/run-web.sh

linux:
	@$(ENV_CMD) && flutter run -d linux

test:
	@$(ENV_CMD) && flutter test

test-all: desktop-test
	@cd laptop-receiver && npm test
	@$(ENV_CMD) && flutter analyze && flutter test

analyze:
	@$(ENV_CMD) && flutter analyze

format:
	@$(ENV_CMD) && dart format lib test

apk:
	@$(ENV_CMD) && flutter build apk --debug

clean:
	@$(ENV_CMD) && flutter clean && flutter pub get
