const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");

const isDev = !app.isPackaged;

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 760,
    height: 520,
    minWidth: 420,
    minHeight: 360,
    backgroundColor: "#f8c4dd",
    title: "Aura Pomodoro",
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    trafficLightPosition: { x: 18, y: 18 },
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  if (isDev) {
    mainWindow.loadURL("http://127.0.0.1:5173");
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle("window:set-always-on-top", (_event, enabled) => {
  if (!mainWindow) return false;
  mainWindow.setAlwaysOnTop(Boolean(enabled), "floating");
  return mainWindow.isAlwaysOnTop();
});

ipcMain.handle("window:set-compact", (_event, enabled) => {
  if (!mainWindow) return false;
  if (enabled) {
    mainWindow.setMinimumSize(360, 300);
    mainWindow.setSize(400, 330, true);
  } else {
    mainWindow.setMinimumSize(420, 360);
    mainWindow.setSize(760, 520, true);
  }
  return true;
});
