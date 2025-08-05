import { Container, Label } from '@playcanvas/pcui';
import { Events } from '../events';

/**
 * Memory Monitor Panel
 * 
 * Shows memory usage information for preloaded sequences.
 */
class MemoryMonitor extends Container {
    private events: Events;
    private memoryLabel: Label;
    private statusLabel: Label;

    constructor(events: Events) {
        super({
            id: 'memory-monitor',
            class: 'memory-monitor-panel'
        });

        this.events = events;
        this.createUI();
        this.setupEventHandlers();
        this.updateDisplay();
    }

    private createUI() {
        // Status label
        this.statusLabel = new Label({
            class: 'memory-status',
            text: 'No sequence loaded'
        });

        // Memory label
        this.memoryLabel = new Label({
            class: 'memory-usage',
            text: 'Memory: 0 MB'
        });

        this.append(this.statusLabel);
        this.append(this.memoryLabel);

        // Add styles
        this.addStyles();
    }

    private addStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .memory-monitor-panel {
                position: fixed;
                bottom: 10px;
                right: 10px;
                background: rgba(42, 42, 42, 0.9);
                border: 1px solid #555;
                border-radius: 4px;
                padding: 8px 12px;
                font-size: 11px;
                color: #ccc;
                font-family: 'Segoe UI', monospace;
                min-width: 140px;
                backdrop-filter: blur(4px);
                z-index: 1000;
                pointer-events: none;
            }
            
            .memory-monitor-panel .memory-status {
                color: #aaa;
                margin-bottom: 2px;
                font-size: 10px;
            }
            
            .memory-monitor-panel .memory-usage {
                color: #4CAF50;
                font-weight: 600;
                font-size: 11px;
            }
            
            .memory-monitor-panel.warning .memory-usage {
                color: #ff9800;
            }
            
            .memory-monitor-panel.critical .memory-usage {
                color: #f44336;
            }
        `;
        document.head.appendChild(style);
    }

    private setupEventHandlers() {
        // Update when preloading completes
        this.events.on('sequence.preloadComplete', () => {
            this.updateDisplay();
        });

        // Update during preloading
        this.events.on('sequence.preloadProgress', () => {
            this.updateDisplay();
        });

        // Clear when sequence is cleared
        this.events.on('scene.clear', () => {
            this.statusLabel.text = 'No sequence loaded';
            this.memoryLabel.text = 'Memory: 0 MB';
            this.removeClass('warning');
            this.removeClass('critical');
        });

        // Update periodically
        setInterval(() => {
            this.updateDisplay();
        }, 2000);
    }

    private updateDisplay() {
        try {
            const status = this.events.invoke('sequence.preloadStatus');
            const memoryInfo = this.events.invoke('sequence.memoryInfo');

            if (!status || !memoryInfo) {
                return;
            }

            // Update status
            if (status.isPreloading) {
                this.statusLabel.text = 'Preloading...';
            } else if (status.isPreloaded) {
                this.statusLabel.text = `${status.frameCount} frames loaded`;
            } else {
                this.statusLabel.text = 'No sequence loaded';
            }

            // Update memory usage
            const memoryMB = memoryInfo.estimatedMB || 0;
            this.memoryLabel.text = `Memory: ${memoryMB.toFixed(1)} MB`;

            // Add warning classes based on memory usage
            this.removeClass('warning');
            this.removeClass('critical');
            
            if (memoryMB > 1000) { // > 1GB
                this.addClass('critical');
            } else if (memoryMB > 500) { // > 500MB
                this.addClass('warning');
            }

            // Add additional info on hover/click
            const tooltip = this.buildTooltip(memoryInfo);
            this.dom.title = tooltip;

        } catch (error) {
            // Silently handle errors when functions aren't available yet
        }
    }

    private buildTooltip(memoryInfo: any): string {
        const lines = [
            `Total Frames: ${memoryInfo.totalFrames}`,
            `Loaded Frames: ${memoryInfo.loadedFrames}`,
            `Average Splats: ${Math.round(memoryInfo.avgSplatCount)}`,
            `Memory Usage: ${memoryInfo.estimatedMB.toFixed(1)} MB`,
            '',
            'Click to copy detailed memory info'
        ];
        return lines.join('\n');
    }

    addClass(className: string) {
        this.dom.classList.add(className);
    }

    removeClass(className: string) {
        this.dom.classList.remove(className);
    }
}

export { MemoryMonitor };