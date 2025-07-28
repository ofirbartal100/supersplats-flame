import { Events } from './events';

// Magic numbers as constants (following user rules)
const DEFAULT_FLAME_PARAM_COUNT = 100;

interface FlameConfig {
    faceGroups: { [groupName: string]: number[] };
    gaussianToFaceMapping: { [gaussianIdx: number]: number };
    parameterNames?: string[];
    numGaussians?: number;
    numFaces?: number;
    textureSize?: number;
}

interface FlameData {
    params: number[];
    faceGroups: { [groupName: string]: number[] };
    gaussianToFaceMapping: { [gaussianIdx: number]: number };
}

class FlameManager {
    private flameConfig: FlameConfig | null = null;
    private currentFlameParams: number[] = [];
    private selectedFaces: Set<number> = new Set();
    private events: Events;

    constructor(events: Events) {
        this.events = events;
        this.setupEventHandlers();
    }

    private setupEventHandlers() {
        // Listen for face selection changes from the UI
        this.events.on('flame.faceSelection.changed', (selectedFaces: number[]) => {
            this.selectedFaces = new Set(selectedFaces);
            this.updateGaussianSelectionFromFaces();
        });

        // Listen for FLAME parameter changes from the UI
        this.events.on('flame.params.changed', (paramIndex: number, value: number, allParams: number[]) => {
            this.currentFlameParams = [...allParams];
            this.events.fire('flame.params.updated', this.currentFlameParams);
        });

        // Listen for FLAME parameter reset
        this.events.on('flame.params.reset', (resetParams: number[]) => {
            this.currentFlameParams = [...resetParams];
            this.events.fire('flame.params.updated', this.currentFlameParams);
        });
    }

    /**
     * Load FLAME configuration from a config object
     */
    loadFlameConfig(config: FlameConfig) {
        this.flameConfig = config;
        console.log('FLAME Configuration loaded:', config);
        this.events.fire('flame.config.loaded', config);
    }

    /**
     * Load FLAME parameters from PLY data
     */
    loadFlameParams(params: number[]) {
        // Ensure we have the right number of parameters
        const paramCount = params.length || DEFAULT_FLAME_PARAM_COUNT;
        this.currentFlameParams = new Array(paramCount).fill(0);
        
        // Copy provided parameters
        for (let i = 0; i < Math.min(params.length, this.currentFlameParams.length); i++) {
            this.currentFlameParams[i] = params[i];
        }

        this.events.fire('flame.params.loaded', this.currentFlameParams);
    }

    /**
     * Get gaussians that correspond to selected faces
     */
    private getGaussiansForSelectedFaces(): number[] {
        if (!this.flameConfig) {
            return [];
        }

        const gaussianIndices: number[] = [];
        const { gaussianToFaceMapping } = this.flameConfig;

        // Find all gaussians that map to selected faces
        for (const [gaussianIdxStr, faceIdx] of Object.entries(gaussianToFaceMapping)) {
            const gaussianIdx = parseInt(gaussianIdxStr, 10);
            if (this.selectedFaces.has(faceIdx)) {
                gaussianIndices.push(gaussianIdx);
            }
        }

        return gaussianIndices;
    }

    /**
     * Update gaussian selection based on selected faces
     */
    private updateGaussianSelectionFromFaces() {
        const gaussianIndices = this.getGaussiansForSelectedFaces();
        
        // Fire event to update gaussian selection
        // This would integrate with the existing selection system
        this.events.fire('flame.gaussianSelection.changed', gaussianIndices);
    }

    /**
     * Select faces by face group
     */
    selectFaceGroup(groupName: string, addToSelection: boolean = false) {
        if (!this.flameConfig || !this.flameConfig.faceGroups[groupName]) {
            return;
        }

        // Clear previous selection unless we're adding to it
        if (!addToSelection) {
            this.selectedFaces.clear();
        }

        const faceIndices = this.flameConfig.faceGroups[groupName];
        faceIndices.forEach(faceIdx => this.selectedFaces.add(faceIdx));
        
        this.events.fire('flame.faceSelection.changed', Array.from(this.selectedFaces));
    }

    /**
     * Unselect faces by face group
     */
    unselectFaceGroup(groupName: string) {
        if (!this.flameConfig || !this.flameConfig.faceGroups[groupName]) {
            return;
        }

        const faceIndices = this.flameConfig.faceGroups[groupName];
        faceIndices.forEach(faceIdx => this.selectedFaces.delete(faceIdx));
        
        this.events.fire('flame.faceSelection.changed', Array.from(this.selectedFaces));
    }

    /**
     * Select individual face
     */
    selectFace(faceIdx: number, addToSelection: boolean = false) {
        // Clear previous selection unless we're adding to it
        if (!addToSelection) {
            this.selectedFaces.clear();
        }
        
        this.selectedFaces.add(faceIdx);
        this.events.fire('flame.faceSelection.changed', Array.from(this.selectedFaces));
    }

    /**
     * Unselect individual face
     */
    unselectFace(faceIdx: number) {
        this.selectedFaces.delete(faceIdx);
        this.events.fire('flame.faceSelection.changed', Array.from(this.selectedFaces));
    }

    /**
     * Clear all face selections
     */
    clearFaceSelection() {
        this.selectedFaces.clear();
        this.events.fire('flame.faceSelection.changed', Array.from(this.selectedFaces));
    }

    /**
     * Get current FLAME parameters
     */
    getFlameParams(): number[] {
        return [...this.currentFlameParams];
    }

    /**
     * Get current selected faces
     */
    getSelectedFaces(): number[] {
        return Array.from(this.selectedFaces);
    }

    /**
     * Get face groups from config
     */
    getFaceGroups(): { [groupName: string]: number[] } {
        return this.flameConfig?.faceGroups || {};
    }

    /**
     * Get gaussian to face mapping
     */
    getGaussianToFaceMapping(): { [gaussianIdx: number]: number } {
        return this.flameConfig?.gaussianToFaceMapping || {};
    }

    /**
     * Parse FLAME configuration from a JSON file
     */
    static parseFlameConfig(configData: any): FlameConfig {
        // Handle the structure from your Python export code
        let gaussianToFaceMapping: { [gaussianIdx: number]: number } = {};
        
        // Check if the data uses the exported structure (gaussian_to_face_mapping)
        if (configData.gaussian_to_face_mapping) {
            // Convert string keys to numbers and values to numbers
            for (const [gaussianIdxStr, faceId] of Object.entries(configData.gaussian_to_face_mapping)) {
                const gaussianIdx = parseInt(gaussianIdxStr, 10);
                gaussianToFaceMapping[gaussianIdx] = faceId as number;
            }
        } else if (configData.gaussianToFaceMapping) {
            // Handle alternative naming convention
            gaussianToFaceMapping = configData.gaussianToFaceMapping;
        }
        
        // Handle face_groups from Python VertexGroups export
        let faceGroups: { [groupName: string]: number[] } = {};
        if (configData.face_groups) {
            // The face_groups come directly from the VertexGroups class
            faceGroups = configData.face_groups;
        } else if (configData.faceGroups) {
            // Handle alternative naming convention
            faceGroups = configData.faceGroups;
        }
        
        return {
            faceGroups,
            gaussianToFaceMapping,
            parameterNames: configData.parameterNames || [],
            numGaussians: configData.num_gaussians,
            numFaces: configData.num_faces,
            textureSize: configData.texture_size
        };
    }

    /**
     * Extract FLAME parameters from PLY data
     */
    static extractFlameParamsFromPly(plyData: any): number[] {
        // Look for FLAME parameters in PLY data
        // This would need to be adapted based on how FLAME params are stored in the PLY
        const flameParams: number[] = [];
        
        // Example: look for flame_param_0, flame_param_1, etc. in PLY properties
        if (plyData.vertex && plyData.vertex.properties) {
            const properties = plyData.vertex.properties;
            
            for (let i = 0; i < DEFAULT_FLAME_PARAM_COUNT; i++) {
                const paramName = `flame_param_${i}`;
                if (properties[paramName] && properties[paramName].length > 0) {
                    flameParams[i] = properties[paramName][0]; // Take first value if array
                } else {
                    flameParams[i] = 0; // Default to 0
                }
            }
        }
        
        return flameParams;
    }
}

export { FlameManager, FlameConfig, FlameData }; 