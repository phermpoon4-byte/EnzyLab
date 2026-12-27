import { Timer } from "three";

// R3F 9.x still expects start/stop and a writable elapsedTime on its frame
// source. Keep it local to the renderer and sample Timer once per frame.
export class FiberTimer {
  private timer = new Timer();
  elapsedTime = 0;
  oldTime = 0;
  running = false;
  autoStart = true;
  start() {
    this.timer.reset();
    this.elapsedTime = 0;
    this.running = true;
  }
  stop() {
    this.running = false;
    this.autoStart = false;
  }
  getDelta() {
    if (!this.running) {
      if (this.autoStart) this.start();
      return 0;
    }
    const dt = this.timer.update().getDelta();
    this.elapsedTime += dt;
    return dt;
  }
  getElapsedTime() {
    return this.elapsedTime;
  }
}
