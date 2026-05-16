#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use sysinfo::System;

#[derive(Serialize)]
struct AppInfo {
    pid: String,
    name: String,
    memory: u64,
}

#[tauri::command]
fn list_running_apps() -> Vec<AppInfo> {
    let mut system = System::new_all();

    system.refresh_all();

    let mut apps = Vec::new();

    for (pid, process) in system.processes() {
        apps.push(AppInfo {
            pid: pid.to_string(),
            name: process.name().to_string(),
            memory: process.memory(),
        });
    }

    apps
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![list_running_apps])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
