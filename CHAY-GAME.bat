@echo off
chcp 65001 >nul
title Vườn Táo Chữ Cái (I - T - L) — Máy Chủ Lớp Học
echo ========================================================
echo   VƯỜN TÁO CHỮ CÁI (I, T, L) — ĐANG KHỞI ĐỘNG SERVER
echo ========================================================
echo.
start "" "http://localhost:5173"
npm run dev
