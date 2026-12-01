import rectangles from '../../common/rectangles.js';
import petRectangles from '../../common/pet-data.js';
import { hitAt, swimTo, duckAt, PET_SEQUENCE } from '../../common/pond.js';

function frame(prefix, number, box) {
  const suffix = number < 10 ? '0' + number : '' + number;
  return {
    src: '/common/frames/' + prefix + suffix + '.png',
    left: box[0] + 'px', top: box[1] + 'px',
    width: box[2] + 'px', height: box[3] + 'px'
  };
}

export default {
  data: {
    action: '',
    orangeFrames: [],
    petFrames: [],
    duckVisible: false,
    duckImage: '/common/duck-right.png',
    duckX: '0px',
    duckY: '0px'
  },
  onInit() {
    this.orangeFrames = rectangles.map((box, index) => frame('f', index + 1, box));
    // Both animations finish with a one-pixel copy of the idle background.
    this.petFrames = PET_SEQUENCE.map(number => number
      ? frame('p', number, petRectangles[number - 1])
      : this.orangeFrames[this.orangeFrames.length - 1]);
    this.swimTimer = null;
    this.duckPose = null;
  },
  tap(event) {
    const x = event.globalX;
    const y = event.globalY;
    const target = hitAt(x, y);
    if (target === 'water') {
      this.guideDuck(x, y);
    } else if (target === 'orange' || target === 'pet') {
      const current = this.$refs[this.action];
      if (current && current.getState() === 'playing') return;
      this.action = target;
      this.$refs[target].start();
    }
  },
  guideDuck(x, y) {
    const now = Date.now();
    const pose = this.swimTimer === null ? this.duckPose : duckAt(this.trip, now - this.startedAt);
    this.trip = swimTo(pose, x, y);
    this.startedAt = now;
    this.drawDuck();
    if (!this.duckPose.done && this.swimTimer === null) {
      this.swimTimer = setInterval(() => this.drawDuck(), 62);
    }
  },
  drawDuck() {
    const pose = duckAt(this.trip, Date.now() - this.startedAt);
    this.duckPose = pose;
    this.duckX = Math.round(pose.x - 38) + 'px';
    this.duckY = Math.round(pose.y - 32) + 'px';
    this.duckImage = pose.left ? '/common/duck-left.png' : '/common/duck-right.png';
    this.duckVisible = true;
    if (pose.done && this.swimTimer !== null) {
      clearInterval(this.swimTimer);
      this.swimTimer = null;
    }
  },
  onHide() {
    if (this.action && this.$refs[this.action].getState() === 'playing') this.$refs[this.action].stop();
    if (this.swimTimer !== null) clearInterval(this.swimTimer);
    this.swimTimer = null;
    this.duckPose = null;
    this.duckVisible = false;
    this.action = '';
  },
  onDestroy() {
    if (this.swimTimer !== null) clearInterval(this.swimTimer);
    this.swimTimer = null;
  }
};
