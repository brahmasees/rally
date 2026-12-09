# Architecture

How Rally works. This file grows with each step.

## Overview

Rally is a web page (HTML + TypeScript) that runs inside a native macOS window.

- **Vite** compiles the TypeScript and serves the page during development.
- **Tauri** wraps the built page in a macOS app and makes the `.dmg`.
