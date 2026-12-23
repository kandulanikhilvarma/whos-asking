// Averages whatever rate the microphone runs at down to 16 kHz and posts 512-sample frames.
const RATE = 16000;
const FRAME = 512;

class Capture extends AudioWorkletProcessor {
  frame = new Float32Array(FRAME);
  filled = 0;
  sum = 0;
  count = 0;
  phase = 0;

  process([input]) {
    const samples = input[0];
    if (!samples) return true;
    for (const sample of samples) {
      this.sum += sample;
      this.count++;
      this.phase += RATE / sampleRate;
      while (this.phase >= 1) {
        this.phase -= 1;
        this.frame[this.filled++] = this.count ? this.sum / this.count : sample;
        this.sum = 0;
        this.count = 0;
        if (this.filled === FRAME) {
          this.port.postMessage(this.frame);
          this.frame = new Float32Array(FRAME);
          this.filled = 0;
        }
      }
    }
    return true;
  }
}

registerProcessor("capture", Capture);
