import { Events } from './events';
import { SelectOp, HideSelectionOp, UnhideAllOp } from './edit-ops';
import { Splat } from './splat';

/**
 * SequenceEditor - Manages operations that apply across all frames in an animation sequence
 * 
 * This handles:
 * - Hide/show selected gaussians across ALL frames
 * - Persistence of visibility masks per frame
 * - Sequence-wide gaussian editing operations
 */

interface FrameVisibilityMask {
    frameIndex: number;
    hiddenGaussians: Set<number>;
}

class SequenceEditor {
    private events: Events;
    private frameMasks: Map<number, Set<number>> = new Map(); // frameIndex -> hiddenGaussians
    private sequenceLength: number = 0;

    constructor(events: Events) {
        this.events = events;
        this.setupEventHandlers();
    }

    private setupEventHandlers() {
        // Listen for sequence changes
        this.events.on('plysequence.setFrames', (files: File[]) => {
            this.sequenceLength = files.length;
            this.frameMasks.clear(); // Reset masks for new sequence
            console.log(`SequenceEditor: New sequence loaded with ${files.length} frames`);
        });

        // Listen for frame changes to apply stored masks
        this.events.on('timeline.frame', (frameIndex: number) => {
            setTimeout(() => this.applyFrameMask(frameIndex), 150); // Delay to ensure splat is loaded
        });
    }

    /**
     * Hide currently selected gaussians across ALL frames in the sequence
     */
    hideSelectedAcrossSequence() {
        const currentSplat = this.getCurrentSplat();
        if (!currentSplat) {
            console.log('SequenceEditor: No splat found to get selection from');
            return;
        }

        // Get currently selected gaussian indices
        const selectedIndices = this.getSelectedGaussianIndices(currentSplat);
        if (selectedIndices.length === 0) {
            console.log('SequenceEditor: No gaussians selected to hide');
            return;
        }

        // Store the hidden gaussians for all frames
        for (let frameIndex = 0; frameIndex < this.sequenceLength; frameIndex++) {
            if (!this.frameMasks.has(frameIndex)) {
                this.frameMasks.set(frameIndex, new Set());
            }
            const frameMask = this.frameMasks.get(frameIndex)!;
            selectedIndices.forEach(idx => frameMask.add(idx));
        }

        // Apply hide operation to current frame
        this.hideGaussiansInCurrentFrame(selectedIndices);

        console.log(`SequenceEditor: Hidden ${selectedIndices.length} gaussians across ${this.sequenceLength} frames`);
        
        // Fire event for UI updates
        this.events.fire('sequence.visibilityChanged', {
            hidden: selectedIndices.length,
            totalFrames: this.sequenceLength
        });
    }

    /**
     * Show all gaussians across ALL frames in the sequence
     */
    showAllAcrossSequence() {
        // Clear all frame masks
        this.frameMasks.clear();

        // Apply unhide operation to current frame
        const currentSplat = this.getCurrentSplat();
        if (currentSplat) {
            this.events.fire('edit.add', new UnhideAllOp(currentSplat));
        }

        console.log(`SequenceEditor: Shown all gaussians across ${this.sequenceLength} frames`);
        
        // Fire event for UI updates
        this.events.fire('sequence.visibilityChanged', {
            hidden: 0,
            totalFrames: this.sequenceLength
        });
    }

    /**
     * Get the currently selected gaussian indices from a splat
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
     * Hide specific gaussian indices in the current frame
     */
    private hideGaussiansInCurrentFrame(gaussianIndices: number[]) {
        const currentSplat = this.getCurrentSplat();
        if (!currentSplat) return;

        const gaussianSet = new Set(gaussianIndices);
        const filter = (i: number) => gaussianSet.has(i);
        
        // First select the gaussians, then hide them
        this.events.fire('edit.add', new SelectOp(currentSplat, 'set', filter));
        this.events.fire('edit.add', new HideSelectionOp(currentSplat));
    }

    /**
     * Apply stored visibility mask to a specific frame
     */
    private applyFrameMask(frameIndex: number) {
        const currentSplat = this.getCurrentSplat();
        if (!currentSplat || !this.frameMasks.has(frameIndex)) {
            return;
        }

        const hiddenGaussians = this.frameMasks.get(frameIndex)!;
        if (hiddenGaussians.size === 0) {
            return;
        }

        // Hide the stored gaussians for this frame
        this.hideGaussiansInCurrentFrame(Array.from(hiddenGaussians));
        
        console.log(`SequenceEditor: Applied mask to frame ${frameIndex}, hiding ${hiddenGaussians.size} gaussians`);
    }

    /**
     * Get the current active splat
     */
    private getCurrentSplat(): Splat | null {
        const splats = this.events.invoke('scene.splats') as Splat[];
        return splats && splats.length > 0 ? splats[0] : null;
    }

    /**
     * Get mask statistics for display
     */
    getMaskStatistics(): { totalFrames: number, framesWithMasks: number, totalHiddenGaussians: number } {
        const framesWithMasks = this.frameMasks.size;
        const totalHiddenGaussians = Array.from(this.frameMasks.values())
            .reduce((total, mask) => total + mask.size, 0);

        return {
            totalFrames: this.sequenceLength,
            framesWithMasks,
            totalHiddenGaussians
        };
    }
}

export { SequenceEditor }; 