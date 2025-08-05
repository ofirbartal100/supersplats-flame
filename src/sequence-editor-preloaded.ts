import { Events } from './events';
import { SelectOp, HideSelectionOp, UnhideAllOp } from './edit-ops';
import { Splat } from './splat';

/**
 * Enhanced SequenceEditor for Preloaded Splats
 * 
 * This version takes advantage of having all splats preloaded in memory
 * to apply edits directly to all frames instantly, eliminating the visual
 * "flicker" of reactive editing.
 */

interface SequenceEditOperation {
    type: 'hide' | 'show' | 'delete' | 'modify';
    gaussianIndices: number[];
    frameIndices?: number[]; // If not specified, applies to all frames
}

class PreloadedSequenceEditor {
    private events: Events;
    private preloadedSplats: Splat[] = [];
    private editOperations: SequenceEditOperation[] = [];
    private isPreloaded = false;

    constructor(events: Events) {
        this.events = events;
        this.setupEventHandlers();
    }

    private setupEventHandlers() {
        // Listen for sequence preload completion
        this.events.on('sequence.preloadComplete', () => {
            this.isPreloaded = true;
            this.preloadedSplats = this.getAllPreloadedSplats();
            console.log(`[PreloadedSequenceEditor] Ready with ${this.preloadedSplats.length} preloaded splats`);
        });

        // Listen for new sequence loading
        this.events.on('plysequence.setFrames', () => {
            this.reset();
        });

        // Expose public API functions
        this.events.function('sequenceEditor.hideSelectedAcrossAll', () => {
            this.hideSelectedAcrossAllFrames();
        });

        this.events.function('sequenceEditor.showAllAcrossAll', () => {
            this.showAllAcrossAllFrames();
        });

        this.events.function('sequenceEditor.getStatistics', () => {
            return this.getEditStatistics();
        });
    }

    /**
     * Hide currently selected gaussians across ALL preloaded frames INSTANTLY
     */
    hideSelectedAcrossAllFrames() {
        if (!this.isPreloaded || this.preloadedSplats.length === 0) {
            console.warn('[PreloadedSequenceEditor] Sequence not preloaded yet');
            return;
        }

        const currentSplat = this.getCurrentVisibleSplat();
        if (!currentSplat) {
            console.warn('[PreloadedSequenceEditor] No current splat found');
            return;
        }

        // Get currently selected gaussian indices
        const selectedIndices = this.getSelectedGaussianIndices(currentSplat);
        if (selectedIndices.length === 0) {
            console.log('[PreloadedSequenceEditor] No gaussians selected');
            return;
        }

        console.log(`[PreloadedSequenceEditor] 🚀 INSTANT HIDE: ${selectedIndices.length} gaussians across ${this.preloadedSplats.length} frames`);

        // Apply edits to ALL preloaded splats immediately (including current)
        this.preloadedSplats.forEach((splat, frameIndex) => {
            if (splat) {
                // Apply the edit directly without any visual operations
                this.hideGaussiansInSplatDirectly(splat, selectedIndices);
                console.log(`[PreloadedSequenceEditor] ✓ Applied to frame ${frameIndex} instantly`);
            }
        });

        // Also ensure current splat is updated
        this.hideGaussiansInSplatDirectly(currentSplat, selectedIndices);

        // Store the operation for statistics
        this.editOperations.push({
            type: 'hide',
            gaussianIndices: selectedIndices
        });

        console.log(`[PreloadedSequenceEditor] ✓ Instantly applied hide operation to all ${this.preloadedSplats.length} frames`);

        // Fire event for UI updates
        this.events.fire('sequence.editApplied', {
            operation: 'hide',
            gaussianCount: selectedIndices.length,
            frameCount: this.preloadedSplats.length
        });
    }

    /**
     * Show all gaussians across ALL preloaded frames INSTANTLY
     */
    showAllAcrossAllFrames() {
        if (!this.isPreloaded || this.preloadedSplats.length === 0) {
            console.warn('[PreloadedSequenceEditor] Sequence not preloaded yet');
            return;
        }

        console.log(`[PreloadedSequenceEditor] 🚀 INSTANT SHOW: Revealing all gaussians across ${this.preloadedSplats.length} frames`);

        // Apply to ALL preloaded splats immediately
        this.preloadedSplats.forEach((splat, frameIndex) => {
            if (splat) {
                this.showAllGaussiansInSplatDirectly(splat);
                console.log(`[PreloadedSequenceEditor] ✓ Revealed frame ${frameIndex} instantly`);
            }
        });

        // Clear edit operations
        this.editOperations = [];

        console.log(`[PreloadedSequenceEditor] ✓ Instantly showed all gaussians in ${this.preloadedSplats.length} frames`);

        // Fire event for UI updates
        this.events.fire('sequence.editApplied', {
            operation: 'show_all',
            gaussianCount: 0,
            frameCount: this.preloadedSplats.length
        });
    }

    /**
     * Apply specific gaussian visibility to a single splat DIRECTLY
     * This bypasses the edit system for instant application
     */
    private hideGaussiansInSplatDirectly(splat: Splat, gaussianIndices: number[]) {
        const state = splat.splatData.getProp('state') as Uint8Array;
        
        // Directly modify the state without creating edit operations
        gaussianIndices.forEach(index => {
            if (index < state.length) {
                // Set hidden flag (State.hidden = 2)
                state[index] = state[index] | 2; // 2 is State.hidden
            }
        });

        // Update the splat's internal state
        splat.updateState(2); // 2 is State.hidden flag
    }

    /**
     * Show all gaussians in a splat DIRECTLY
     */
    private showAllGaussiansInSplatDirectly(splat: Splat) {
        const state = splat.splatData.getProp('state') as Uint8Array;
        
        // Clear all hidden flags directly
        for (let i = 0; i < state.length; i++) {
            state[i] = state[i] & (~2); // Clear State.hidden (2)
        }

        // Update the splat's internal state
        splat.updateState(2); // 2 is State.hidden flag
    }

    /**
     * DEPRECATED: This method caused the visual flicker
     * We now apply edits directly to all frames including current
     */
    private hideGaussiansInCurrentFrame(gaussianIndices: number[]) {
        // This method is no longer used - we apply directly instead
        console.warn('[PreloadedSequenceEditor] hideGaussiansInCurrentFrame is deprecated');
    }

    /**
     * Get currently selected gaussian indices from a splat
     */
    private getSelectedGaussianIndices(splat: Splat): number[] {
        const state = splat.splatData.getProp('state') as Uint8Array;
        const selectedIndices: number[] = [];
        
        for (let i = 0; i < state.length; i++) {
            if ((state[i] & 1) !== 0) { // Check if selected (State.selected = 1)
                selectedIndices.push(i);
            }
        }
        
        return selectedIndices;
    }

    /**
     * Get the currently visible splat (not all splats, just the visible one)
     */
    private getCurrentVisibleSplat(): Splat | null {
        const splats = this.events.invoke('scene.splats') as Splat[];
        return splats?.find(splat => splat.visible) || null;
    }

    /**
     * Get all preloaded splats from the sequence manager
     */
    private getAllPreloadedSplats(): Splat[] {
        try {
            const status = this.events.invoke('sequence.preloadStatus');
            if (!status?.isPreloaded) {
                return [];
            }

            // Access the preloaded splats from the sequence manager
            // We need to get this from the ply-sequence-preloaded module
            return this.events.invoke('sequence.getAllSplats') || [];
        } catch (error) {
            console.warn('[PreloadedSequenceEditor] Could not get preloaded splats:', error);
            return [];
        }
    }

    /**
     * Reset editor state
     */
    private reset() {
        this.preloadedSplats = [];
        this.editOperations = [];
        this.isPreloaded = false;
        console.log('[PreloadedSequenceEditor] Reset for new sequence');
    }

    /**
     * Get statistics about applied edits
     */
    getEditStatistics() {
        const totalHiddenGaussians = this.editOperations
            .filter(op => op.type === 'hide')
            .reduce((sum, op) => sum + op.gaussianIndices.length, 0);

        return {
            totalOperations: this.editOperations.length,
            totalHiddenGaussians,
            framesWithEdits: this.preloadedSplats.length,
            totalFrames: this.preloadedSplats.length,
            isPreloaded: this.isPreloaded
        };
    }

    /**
     * Apply a specific edit operation to specific frames
     */
    applyEditToFrames(operation: SequenceEditOperation, frameIndices?: number[]) {
        const targetFrames = frameIndices || Array.from({ length: this.preloadedSplats.length }, (_, i) => i);
        
        targetFrames.forEach(frameIndex => {
            const splat = this.preloadedSplats[frameIndex];
            if (!splat) return;

            switch (operation.type) {
                case 'hide':
                    this.hideGaussiansInSplatDirectly(splat, operation.gaussianIndices);
                    break;
                case 'show':
                    this.showAllGaussiansInSplatDirectly(splat);
                    break;
            }
        });

        this.editOperations.push(operation);
    }
}

export { PreloadedSequenceEditor, SequenceEditOperation };