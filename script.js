class AudioEngine {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }

    playTone(freq, duration = 0.5) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.frequency.value = freq;
        osc.type = 'sine';
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
        osc.stop(this.ctx.currentTime + duration);
    }
}

const NOTES = {
    'C4': 261.63,
    'E4': 329.63,
    'G4': 392.00
};

const NOTE_KEYS = ['C4', 'E4', 'G4'];

class MonkeyTest {
    constructor() {
        this.audio = new AudioEngine();
        this.currentStep = 0;
        this.lastNoteTime = 0;
        this.inputSequence = [];
        this.targetMelody = [];
        this.melodyScore = 0;
        this.rhythmScore = 0;
        this.isPlaying = false;
        
        this.ui = {
            status: document.getElementById('status'),
            reward: document.getElementById('reward-area'),
            keys: document.querySelectorAll('.key'),
            startBtn: document.getElementById('start-btn'),
            scores: document.getElementById('scores')
        };

        this.init();
    }

    init() {
        this.ui.startBtn.addEventListener('click', () => this.startExperiment());
        this.ui.keys.forEach(key => {
            key.addEventListener('mousedown', (e) => this.handleInput(e.target.dataset.note));
        });
    }

    startExperiment() {
        if (this.audio.ctx.state === 'suspended') {
            this.audio.ctx.resume();
        }
        this.generateRandomMelody();
        this.resetSequence();
        this.ui.status.textContent = 'Listen to the melody...';
        this.playMelody();
    }

    generateRandomMelody() {
        this.targetMelody = [];
        for (let i = 0; i < 3; i++) {
            const randomNote = NOTE_KEYS[Math.floor(Math.random() * NOTE_KEYS.length)];
            const randomDuration = Math.random() * 500 + 300; // 300-800ms
            this.targetMelody.push({ note: randomNote, duration: randomDuration });
        }
    }

    async playMelody() {
        this.isPlaying = true;
        this.ui.keys.forEach(key => key.classList.add('disabled'));
        this.ui.startBtn.disabled = true;
        for (let step of this.targetMelody) {
            this.highlightKey(step.note);
            this.audio.playTone(NOTES[step.note]);
            await new Promise(r => setTimeout(r, step.duration));
        }
        this.ui.keys.forEach(key => key.classList.remove('disabled'));
        this.ui.startBtn.disabled = false;
        this.ui.status.textContent = 'Your turn!';
        this.isPlaying = false;
        this.lastNoteTime = Date.now();
    }

    highlightKey(note) {
        const key = document.querySelector(`.key[data-note="${note}"]`);
        if (key) {
            key.classList.add('active');
            setTimeout(() => key.classList.remove('active'), 200);
        }
    }

    handleInput(note) {
        if (this.isPlaying) return;

        const now = Date.now();
        const timeDelta = now - this.lastNoteTime;
        this.lastNoteTime = now;

        this.audio.playTone(NOTES[note]);
        this.highlightKey(note);

        const expectedNote = this.targetMelody[this.currentStep];

        // Check Note Correctness
        if (note === expectedNote.note) {
            this.melodyScore++;
        }

        // Check Rhythm
        const expectedDuration = this.currentStep === 0 ? 0 : this.targetMelody[this.currentStep - 1].duration;
        if (this.currentStep > 0) { 
            const diff = Math.abs(timeDelta - expectedDuration);
            const accuracy = Math.max(0, 1 - (diff / expectedDuration));
            this.rhythmScore += accuracy;
        }

        this.currentStep++;

        if (this.currentStep >= this.targetMelody.length) {
            this.succeed();
        }
    }

    succeed() {
        //this.showReward("🍌 BANANA! Reward!");
        this.ui.status.textContent = "Sequence Complete!";
        
        const melodyPercentage = Math.round((this.melodyScore / this.targetMelody.length) * 100);
        const rhythmAvg = this.rhythmScore / (this.targetMelody.length - 1);
        const rhythmPercentage = Math.round(rhythmAvg * 100);
        
        this.ui.scores.textContent = `Melody: ${melodyPercentage}% | Rhythm: ${rhythmPercentage}%`;
        
        setTimeout(() => this.resetSequence(), 3000);
    }

    showReward(msg) {
        this.ui.reward.textContent = msg;
        setTimeout(() => {
            this.ui.reward.textContent = "";
        }, 1500);
    }

    resetSequence() {
        this.currentStep = 0;
        this.inputSequence = [];
        this.melodyScore = 0;
        this.rhythmScore = 0;
        this.ui.scores.textContent = '';
    }
}

new MonkeyTest();
