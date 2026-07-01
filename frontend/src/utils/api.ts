// src/utils/api.ts
import axios from "axios";
import { store } from "@/store/store";

const rawBase = (import.meta as any).env?.VITE_API_URL || "http://localhost:8000";
export const API_BASE = rawBase.endsWith("/") ? rawBase.slice(0, -1) : rawBase;

export const wsBaseFromHttp = (httpBase: string) => {
  if (httpBase.startsWith("https://")) return httpBase.replace(/^https:\/\//i, "wss://");
  if (httpBase.startsWith("http://")) return httpBase.replace(/^http:\/\//i, "ws://");
  return `ws://${httpBase.replace(/^\/\//, "")}`;
};

export const WS_BASE = wsBaseFromHttp(API_BASE);

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: false,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const state = store.getState?.();
  const token =
    state?.auth?.token ||
    (typeof localStorage !== "undefined" ? localStorage.getItem("token") : null);

  config.headers = config.headers ?? {};
  if (token) (config.headers as any).Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(err)
);
