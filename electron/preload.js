const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("auraWindow", {
  setAlwaysOnTop: (enabled) => ipcRenderer.invoke("window:set-always-on-top", enabled),
  setCompact: (enabled) => ipcRenderer.invoke("window:set-compact", enabled)
});
