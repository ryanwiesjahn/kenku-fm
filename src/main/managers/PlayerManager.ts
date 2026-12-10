import { ipcMain, BrowserWindow, webContents } from "electron";
import Fastify, { FastifyInstance } from "fastify";
import { registerRemote } from "../remote";
import {
  defaultPlaylistTransition,
  PlaylistTransition,
} from "../../types/player";

declare const PLAYER_WINDOW_WEBPACK_ENTRY: string;
declare const PLAYER_WINDOW_PRELOAD_WEBPACK_ENTRY: string;

export class PlayerManager {
  registeredViewId?: number;
  fastify: FastifyInstance | null = null;
  address = "127.0.0.1";
  port = "3333";
  // Kept in the main process so a player view that loads after the settings
  // were sent can still read them
  transition: PlaylistTransition = defaultPlaylistTransition;

  constructor() {
    ipcMain.on("PLAYER_GET_URL", this._handleGetURL);
    ipcMain.on("PLAYER_GET_PRELOAD_URL", this._handleGetPreloadURL);
    ipcMain.on("PLAYER_REGISTER_VIEW", this._handleRegisterView);
    ipcMain.on("PLAYER_START_REMOTE", this._handleStartRemote);
    ipcMain.on("PLAYER_STOP_REMOTE", this._handleStopRemote);
    ipcMain.on("PLAYER_SET_TRANSITION", this._handleSetTransition);
    ipcMain.on("PLAYER_GET_TRANSITION", this._handleGetTransition);
    ipcMain.on("PLAYER_NAVIGATE", this._handleNavigate);
    ipcMain.on("PLAYER_LOCATION", this._handleLocation);
  }

  destroy() {
    ipcMain.off("PLAYER_GET_URL", this._handleGetURL);
    ipcMain.off("PLAYER_GET_PRELOAD_URL", this._handleGetPreloadURL);
    ipcMain.off("PLAYER_REGISTER_VIEW", this._handleRegisterView);
    ipcMain.off("PLAYER_START_REMOTE", this._handleStartRemote);
    ipcMain.off("PLAYER_STOP_REMOTE", this._handleStopRemote);
    ipcMain.off("PLAYER_SET_TRANSITION", this._handleSetTransition);
    ipcMain.off("PLAYER_GET_TRANSITION", this._handleGetTransition);
    ipcMain.off("PLAYER_NAVIGATE", this._handleNavigate);
    ipcMain.off("PLAYER_LOCATION", this._handleLocation);
    this.stopRemote();
  }

  getView() {
    if (this.registeredViewId) {
      return webContents.fromId(this.registeredViewId);
    }
  }

  startRemote(address: string, port: string) {
    this.address = address;
    this.port = port;

    this.fastify = Fastify();

    registerRemote(this);

    this.fastify.listen(this.port, this.address, (err) => {
      const windows = BrowserWindow.getAllWindows();
      if (err) {
        for (const window of windows) {
          window.webContents.send("ERROR", err.message);
        }
        this.stopRemote();
      } else {
        for (const window of windows) {
          window.webContents.send("PLAYER_REMOTE_ENABLED", true);
        }
      }
    });
  }

  stopRemote() {
    if (this.fastify) {
      this.fastify.close();
      this.fastify = null;

      const windows = BrowserWindow.getAllWindows();
      for (const window of windows) {
        window.webContents.send("PLAYER_REMOTE_ENABLED", false);
      }
    }
  }

  getRemoteInfo() {
    return `Running: ${this.fastify !== null}\nAddress: ${
      this.address
    }\nPort: ${this.port}`;
  }

  _handleStartRemote = (
    _: Electron.IpcMainEvent,
    address: string,
    port: string
  ) => this.startRemote(address, port);

  _handleStopRemote = () => this.stopRemote();

  _handleGetURL = (event: Electron.IpcMainEvent) => {
    event.returnValue = PLAYER_WINDOW_WEBPACK_ENTRY;
  };

  _handleGetPreloadURL = (event: Electron.IpcMainEvent) => {
    event.returnValue = PLAYER_WINDOW_PRELOAD_WEBPACK_ENTRY;
  };

  _handleSetTransition = (
    _: Electron.IpcMainEvent,
    transition: PlaylistTransition,
  ) => {
    this.transition = transition;
    this.getView()?.send("PLAYER_TRANSITION", transition);
  };

  _handleGetTransition = (event: Electron.IpcMainEvent) => {
    event.returnValue = this.transition;
  };

  // The sidebar lives in the shell window and the pages in the player view,
  // so page changes go through here in both directions
  _handleNavigate = (_: Electron.IpcMainEvent, path: string) => {
    this.getView()?.send("PLAYER_NAVIGATE", path);
  };

  _handleLocation = (_: Electron.IpcMainEvent, path: string) => {
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send("PLAYER_LOCATION", path);
    }
  };

  _handleRegisterView = (_: Electron.IpcMainEvent, viewId: number) => {
    this.registeredViewId = viewId;
  };
}
