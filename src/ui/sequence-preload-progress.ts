import { Container } from '@playcanvas/pcui';
import { Events } from '../events';

interface PreloadProgress {
    loaded: number;
    total: number;
    currentFile?: string;
    memoryUsage?: number;
}

/**
 * Sequence Preload Progress UI
 * 
 * Shows a progress bar and status information while preloading sequence frames.
 */
class SequencePreloadProgress extends Container {
    private events: Events;
    private progressBar: HTMLElement;
    private statusText: HTMLElement;
    private memoryText: HTMLElement;
    private overlay: HTMLElement;

    constructor(events: Events) {
        super({
            id: 'sequence-preload-progress',
            class: 'sequence-preload-overlay'
        });

        this.events = events;
        this.createUI();
        this.setupEventHandlers();
        this.hide();
    }

    private createUI() {
        // Create overlay background
        this.overlay = document.createElement('div');
        this.overlay.className = 'preload-overlay-background';
        
        // Create container
        const container = document.createElement('div');
        container.className = 'preload-container';
        
        // Title
        const title = document.createElement('h3');
        title.textContent = 'Preloading Sequence Frames';
        title.className = 'preload-title';
        
        // Status text
        this.statusText = document.createElement('div');
        this.statusText.className = 'preload-status';
        this.statusText.textContent = 'Preparing to load frames...';
        
        // Progress bar container
        const progressContainer = document.createElement('div');
        progressContainer.className = 'preload-progress-container';
        
        // Progress bar
        this.progressBar = document.createElement('div');
        this.progressBar.className = 'preload-progress-bar';
        
        const progressFill = document.createElement('div');
        progressFill.className = 'preload-progress-fill';
        this.progressBar.appendChild(progressFill);
        
        // Progress text
        const progressText = document.createElement('div');
        progressText.className = 'preload-progress-text';
        progressText.textContent = '0%';
        
        progressContainer.appendChild(this.progressBar);
        progressContainer.appendChild(progressText);
        
        // Memory usage text
        this.memoryText = document.createElement('div');
        this.memoryText.className = 'preload-memory';
        this.memoryText.textContent = 'Memory usage: 0 MB';
        
        // Assembly
        container.appendChild(title);
        container.appendChild(this.statusText);
        container.appendChild(progressContainer);
        container.appendChild(this.memoryText);
        
        this.overlay.appendChild(container);
        this.dom.appendChild(this.overlay);
        
        // Add CSS styles
        this.addStyles();
    }

    private addStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .sequence-preload-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 10000;
                pointer-events: none;
            }
            
            .preload-overlay-background {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.8);
                backdrop-filter: blur(4px);
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            .preload-container {
                background: #2a2a2a;
                border: 1px solid #555;
                border-radius: 8px;
                padding: 30px;
                min-width: 400px;
                max-width: 500px;
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
                color: white;
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            }
            
            .preload-title {
                margin: 0 0 20px 0;
                font-size: 18px;
                font-weight: 600;
                text-align: center;
                color: #fff;
            }
            
            .preload-status {
                margin-bottom: 15px;
                font-size: 14px;
                color: #ccc;
                text-align: center;
                min-height: 20px;
            }
            
            .preload-progress-container {
                position: relative;
                margin-bottom: 15px;
            }
            
            .preload-progress-bar {
                width: 100%;
                height: 8px;
                background: #444;
                border-radius: 4px;
                overflow: hidden;
                position: relative;
            }
            
            .preload-progress-fill {
                height: 100%;
                background: linear-gradient(90deg, #4CAF50, #66BB6A);
                border-radius: 4px;
                width: 0%;
                transition: width 0.3s ease;
                position: relative;
            }
            
            .preload-progress-fill::after {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                bottom: 0;
                right: 0;
                background-image: linear-gradient(
                    -45deg,
                    rgba(255, 255, 255, .2) 25%,
                    transparent 25%,
                    transparent 50%,
                    rgba(255, 255, 255, .2) 50%,
                    rgba(255, 255, 255, .2) 75%,
                    transparent 75%,
                    transparent
                );
                background-size: 50px 50px;
                animation: move 2s linear infinite;
            }
            
            @keyframes move {
                0% {
                    background-position: 0 0;
                }
                100% {
                    background-position: 50px 50px;
                }
            }
            
            .preload-progress-text {
                position: absolute;
                top: 15px;
                left: 0;
                right: 0;
                text-align: center;
                font-size: 12px;
                color: #bbb;
                font-weight: 600;
            }
            
            .preload-memory {
                font-size: 12px;
                color: #999;
                text-align: center;
            }
        `;
        document.head.appendChild(style);
    }

    private setupEventHandlers() {
        this.events.on('sequence.preloadProgress', (progress: PreloadProgress) => {
            this.updateProgress(progress);
        });

        this.events.on('sequence.preloadComplete', (data: any) => {
            this.showComplete(data);
            setTimeout(() => this.hide(), 2000); // Hide after 2 seconds
        });

        this.events.on('sequence.preloadError', (error: any) => {
            this.showError(error);
            setTimeout(() => this.hide(), 5000); // Hide after 5 seconds
        });

        // Show when preloading starts
        this.events.on('plysequence.setFrames', () => {
            this.show();
        });
    }

    private updateProgress(progress: PreloadProgress) {
        const percentage = Math.round((progress.loaded / progress.total) * 100);
        
        // Update progress bar
        const progressFill = this.progressBar.querySelector('.preload-progress-fill') as HTMLElement;
        const progressText = this.progressBar.parentElement?.querySelector('.preload-progress-text') as HTMLElement;
        
        if (progressFill) {
            progressFill.style.width = `${percentage}%`;
        }
        
        if (progressText) {
            progressText.textContent = `${percentage}%`;
        }
        
        // Update status text
        if (progress.currentFile) {
            this.statusText.textContent = `Loading: ${progress.currentFile} (${progress.loaded}/${progress.total})`;
        } else {
            this.statusText.textContent = `Loaded ${progress.loaded} of ${progress.total} frames`;
        }
        
        // Update memory usage
        if (progress.memoryUsage !== undefined) {
            const mb = (progress.memoryUsage / 1024 / 1024).toFixed(1);
            this.memoryText.textContent = `Memory usage: ${mb} MB`;
        }
    }

    private showComplete(data: any) {
        const frameCount = data.frameCount || 0;
        const memoryMB = ((data.memoryUsage || 0) / 1024 / 1024).toFixed(1);
        
        this.statusText.textContent = `✓ Successfully preloaded ${frameCount} frames!`;
        this.memoryText.textContent = `Total memory usage: ${memoryMB} MB`;
        
        // Update progress to 100%
        const progressFill = this.progressBar.querySelector('.preload-progress-fill') as HTMLElement;
        const progressText = this.progressBar.parentElement?.querySelector('.preload-progress-text') as HTMLElement;
        
        if (progressFill) {
            progressFill.style.width = '100%';
        }
        
        if (progressText) {
            progressText.textContent = '100%';
        }
    }

    private showError(error: any) {
        this.statusText.textContent = `❌ Error preloading frames: ${error.message || error}`;
        this.statusText.style.color = '#ff6b6b';
    }

    show() {
        this.dom.style.display = 'block';
        this.overlay.style.pointerEvents = 'auto';
    }

    hide() {
        this.dom.style.display = 'none';
        this.overlay.style.pointerEvents = 'none';
    }
}

export { SequencePreloadProgress };