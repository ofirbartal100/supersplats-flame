import { Button, Container, Label } from '@playcanvas/pcui';
import { Events } from '../events';

/**
 * Sequence Editing Panel
 * 
 * Provides UI controls for sequence-wide editing operations
 * that work with preloaded splats for instant application.
 */
class SequenceEditingPanel extends Container {
    private events: Events;
    private hideButton: Button;
    private showButton: Button;
    private statusLabel: Label;
    private statsLabel: Label;

    constructor(events: Events) {
        super({
            id: 'sequence-editing-panel',
            class: 'sequence-editing-panel'
        });

        this.events = events;
        this.createUI();
        this.setupEventHandlers();
        this.updateStatus();
    }

    private createUI() {
        // Title
        const title = new Label({
            class: 'panel-title',
            text: 'Sequence Editing'
        });

        // Status label
        this.statusLabel = new Label({
            class: 'status-label',
            text: 'No sequence loaded'
        });

        // Hide selected across all frames button
        this.hideButton = new Button({
            class: ['sequence-edit-button', 'hide-button'],
            text: 'Hide Selected (All Frames)',
            enabled: false
        });

        // Show all across all frames button
        this.showButton = new Button({
            class: ['sequence-edit-button', 'show-button'],
            text: 'Show All (All Frames)',
            enabled: false
        });

        // Statistics label
        this.statsLabel = new Label({
            class: 'stats-label',
            text: 'No edits applied'
        });

        // Instructions
        const instructions = new Label({
            class: 'instructions',
            text: 'Select gaussians, then use buttons above to apply edits instantly across all frames.'
        });

        this.append(title);
        this.append(this.statusLabel);
        this.append(this.hideButton);
        this.append(this.showButton);
        this.append(this.statsLabel);
        this.append(instructions);

        // Add styles
        this.addStyles();
    }

    private addStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .sequence-editing-panel {
                padding: 12px;
                background: #2a2a2a;
                border: 1px solid #444;
                border-radius: 4px;
                margin: 8px;
                min-width: 200px;
            }
            
            .sequence-editing-panel .panel-title {
                font-weight: 600;
                font-size: 13px;
                color: #fff;
                margin-bottom: 8px;
                text-align: center;
            }
            
            .sequence-editing-panel .status-label {
                font-size: 11px;
                color: #aaa;
                margin-bottom: 8px;
                text-align: center;
            }
            
            .sequence-editing-panel .sequence-edit-button {
                width: 100%;
                margin-bottom: 6px;
                padding: 8px;
                font-size: 11px;
                border-radius: 3px;
                border: 1px solid #555;
                cursor: pointer;
                transition: all 0.2s ease;
            }
            
            .sequence-editing-panel .sequence-edit-button:enabled {
                background: #3a3a3a;
                color: #fff;
            }
            
            .sequence-editing-panel .sequence-edit-button:enabled:hover {
                background: #4a4a4a;
                border-color: #666;
            }
            
            .sequence-editing-panel .hide-button:enabled:hover {
                background: #4a3a3a;
                border-color: #d32f2f;
                color: #ff6b6b;
            }
            
            .sequence-editing-panel .show-button:enabled:hover {
                background: #3a4a3a;
                border-color: #4caf50;
                color: #66bb6a;
            }
            
            .sequence-editing-panel .sequence-edit-button:disabled {
                background: #1a1a1a;
                color: #666;
                cursor: not-allowed;
                border-color: #333;
            }
            
            .sequence-editing-panel .stats-label {
                font-size: 10px;
                color: #888;
                margin-bottom: 8px;
                text-align: center;
                padding: 4px 6px;
                background: #1a1a1a;
                border-radius: 3px;
                border: 1px solid #333;
            }
            
            .sequence-editing-panel .instructions {
                font-size: 9px;
                color: #666;
                text-align: center;
                line-height: 1.3;
                font-style: italic;
            }
            
            .sequence-editing-panel.enabled .status-label {
                color: #4caf50;
            }
            
            .sequence-editing-panel.processing .status-label {
                color: #ff9800;
            }
        `;
        document.head.appendChild(style);
    }

    private setupEventHandlers() {
        // Hide selected button
        this.hideButton.on('click', () => {
            this.events.invoke('sequenceEditor.hideSelectedAcrossAll');
        });

        // Show all button
        this.showButton.on('click', () => {
            this.events.invoke('sequenceEditor.showAllAcrossAll');
        });

        // Listen for sequence preload events
        this.events.on('sequence.preloadComplete', () => {
            this.updateStatus();
        });

        this.events.on('sequence.editApplied', () => {
            this.updateStatus();
        });

        this.events.on('plysequence.setFrames', () => {
            this.updateStatus();
        });

        // Update status periodically
        setInterval(() => {
            this.updateStatus();
        }, 1000);
    }

    private updateStatus() {
        try {
            const status = this.events.invoke('sequence.preloadStatus');
            const stats = this.events.invoke('sequenceEditor.getStatistics');

            if (!status) {
                this.statusLabel.text = 'No sequence loaded';
                this.hideButton.enabled = false;
                this.showButton.enabled = false;
                this.statsLabel.text = 'No edits applied';
                this.removeClass('enabled');
                this.removeClass('processing');
                return;
            }

            if (status.isPreloading) {
                this.statusLabel.text = 'Preloading frames...';
                this.hideButton.enabled = false;
                this.showButton.enabled = false;
                this.addClass('processing');
                this.removeClass('enabled');
            } else if (status.isPreloaded) {
                this.statusLabel.text = `${status.frameCount} frames ready`;
                this.hideButton.enabled = true;
                this.showButton.enabled = true;
                this.addClass('enabled');
                this.removeClass('processing');
            } else {
                this.statusLabel.text = 'Sequence not ready';
                this.hideButton.enabled = false;
                this.showButton.enabled = false;
                this.removeClass('enabled');
                this.removeClass('processing');
            }

            // Update statistics
            if (stats) {
                if (stats.totalOperations === 0) {
                    this.statsLabel.text = 'No edits applied';
                } else {
                    this.statsLabel.text = `${stats.totalHiddenGaussians} gaussians hidden across ${stats.totalFrames} frames`;
                }
            }

        } catch (error) {
            // Silently handle errors when functions aren't available yet
            this.statusLabel.text = 'Initializing...';
            this.hideButton.enabled = false;
            this.showButton.enabled = false;
        }
    }

    addClass(className: string) {
        this.dom.classList.add(className);
    }

    removeClass(className: string) {
        this.dom.classList.remove(className);
    }
}

export { SequenceEditingPanel };