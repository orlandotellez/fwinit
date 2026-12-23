/*
 * Desktop entry point for fwinit Studio; delegates to the library run loop.
 */

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    fwinit_studio_lib::run()
}
