import { BooleanInput, Button, Container, Label, NumericInput, SelectInput, VectorInput } from '@playcanvas/pcui';

import { Events } from '../events';
import { localize } from './localization';
import { Tooltips } from './tooltips';

const FLAME_PARAM_COUNT = 100; // Common number of FLAME parameters
// Default face groups - will be replaced by loaded configuration
const DEFAULT_FACE_GROUPS = {
    'left_eye': 'Left Eye',
    'right_eye': 'Right Eye',
    'mouth': 'Mouth', 
    'nose': 'Nose',
    'forehead': 'Forehead',
    'chin': 'Chin'
};

class FlamePanel extends Container {
    private flameParams: number[] = new Array(FLAME_PARAM_COUNT).fill(0);
    private faceGroups: { [key: string]: number[] } = {};
    private paramInputs: NumericInput[] = [];

    constructor(events: Events, tooltips: Tooltips, args = {}) {
        args = {
            ...args,
            id: 'flame-panel',
            class: 'panel',
            hidden: true
        };

        super(args);

        // stop pointer events bubbling
        ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'dblclick'].forEach((eventName) => {
            this.dom.addEventListener(eventName, (event: Event) => event.stopPropagation());
        });

        // header
        const header = new Container({
            class: 'panel-header'
        });

        const icon = new Label({
            class: 'panel-header-icon',
            text: '\uE158' // flame icon
        });

        const label = new Label({
            class: 'panel-header-label',
            text: localize('flame.title')
        });

        header.append(icon);
        header.append(label);

        // face selection section
        const faceSelectionHeader = new Container({
            class: 'flame-section-header'
        });

        const faceSelectionLabel = new Label({
            text: localize('flame.faceSelection'),
            class: 'flame-section-label'
        });

        faceSelectionHeader.append(faceSelectionLabel);

        // face group selection
        const faceGroupRow = new Container({
            class: 'flame-panel-row'
        });

        const faceGroupLabel = new Label({
            text: localize('flame.faceGroup'),
            class: 'flame-panel-row-label'
        });

        const faceGroupSelect = new SelectInput({
            class: 'flame-panel-row-control',
            options: Object.entries(DEFAULT_FACE_GROUPS).map(([key, name]) => ({
                v: key,
                t: name
            }))
        });

        const selectGroupButton = new Button({
            class: 'flame-panel-button',
            text: localize('flame.selectGroup')
        });

        const unselectGroupButton = new Button({
            class: 'flame-panel-button',
            text: localize('flame.unselectGroup')
        });

        faceGroupRow.append(faceGroupLabel);
        faceGroupRow.append(faceGroupSelect);
        faceGroupRow.append(selectGroupButton);
        faceGroupRow.append(unselectGroupButton);

        // individual face selection
        const faceIndexRow = new Container({
            class: 'flame-panel-row'
        });

        const faceIndexLabel = new Label({
            text: localize('flame.faceIndex'),
            class: 'flame-panel-row-label'
        });

        const faceIndexInput = new NumericInput({
            class: 'flame-panel-row-control',
            min: 0,
            max: 10000,
            precision: 0,
            value: 0
        });

        const selectFaceButton = new Button({
            class: 'flame-panel-button',
            text: localize('flame.selectFace')
        });

        const unselectFaceButton = new Button({
            class: 'flame-panel-button',
            text: localize('flame.unselectFace')
        });

        faceIndexRow.append(faceIndexLabel);
        faceIndexRow.append(faceIndexInput);
        faceIndexRow.append(selectFaceButton);
        faceIndexRow.append(unselectFaceButton);

        // clear selection
        const clearSelectionRow = new Container({
            class: 'flame-panel-row'
        });

        const clearSelectionButton = new Button({
            class: 'flame-panel-button-full',
            text: localize('flame.clearSelection')
        });

        clearSelectionRow.append(clearSelectionButton);

        // FLAME parameters section
        const flameParamsHeader = new Container({
            class: 'flame-section-header'
        });

        const flameParamsLabel = new Label({
            text: localize('flame.parameters'),
            class: 'flame-section-label'
        });

        flameParamsHeader.append(flameParamsLabel);

        // scrollable parameters container
        const paramsContainer = new Container({
            class: 'flame-params-container'
        });

        // create parameter inputs (showing first 20 for now)
        const paramCount = 20;
        for (let i = 0; i < paramCount; i++) {
            const paramRow = new Container({
                class: 'flame-panel-row'
            });

            const paramLabel = new Label({
                text: `${localize('flame.param')} ${i}`,
                class: 'flame-panel-row-label'
            });

            const paramInput = new NumericInput({
                class: 'flame-panel-row-control',
                min: -5,
                max: 5,
                step: 0.01,
                precision: 3,
                value: 0
            });

            this.paramInputs.push(paramInput);

            paramRow.append(paramLabel);
            paramRow.append(paramInput);
            paramsContainer.append(paramRow);
        }

        // reset parameters button
        const resetParamsRow = new Container({
            class: 'flame-panel-row'
        });

        const resetParamsButton = new Button({
            class: 'flame-panel-button-full',
            text: localize('flame.resetParams')
        });

        resetParamsRow.append(resetParamsButton);

        // build the panel
        this.append(header);
        this.append(faceSelectionHeader);
        this.append(faceGroupRow);
        this.append(faceIndexRow);
        this.append(clearSelectionRow);
        this.append(flameParamsHeader);
        this.append(paramsContainer);
        this.append(resetParamsRow);

        // event handlers

        // face group selection
        selectGroupButton.on('click', (event: any) => {
            const groupKey = faceGroupSelect.value as string;
            const flameManager = (window as any).flameManager;
            if (flameManager) {
                // Use shift key to determine if we should add to selection
                const addToSelection = event?.shiftKey || false;
                flameManager.selectFaceGroup(groupKey, addToSelection);
            }
        });

        unselectGroupButton.on('click', () => {
            const groupKey = faceGroupSelect.value as string;
            const flameManager = (window as any).flameManager;
            if (flameManager) {
                flameManager.unselectFaceGroup(groupKey);
            }
        });

        // individual face selection
        selectFaceButton.on('click', (event: any) => {
            const faceIdx = faceIndexInput.value;
            const flameManager = (window as any).flameManager;
            if (flameManager) {
                // Use shift key to determine if we should add to selection
                const addToSelection = event?.shiftKey || false;
                flameManager.selectFace(faceIdx, addToSelection);
            }
        });

        unselectFaceButton.on('click', () => {
            const faceIdx = faceIndexInput.value;
            const flameManager = (window as any).flameManager;
            if (flameManager) {
                flameManager.unselectFace(faceIdx);
            }
        });

        // clear all face selection
        clearSelectionButton.on('click', () => {
            const flameManager = (window as any).flameManager;
            if (flameManager) {
                flameManager.clearFaceSelection();
            }
        });

        // parameter change handlers
        this.paramInputs.forEach((input, index) => {
            input.on('change', (value: number) => {
                this.flameParams[index] = value;
                events.fire('flame.params.changed', index, value, this.flameParams);
            });
        });

        // reset parameters
        resetParamsButton.on('click', () => {
            this.flameParams.fill(0);
            this.paramInputs.forEach(input => {
                input.value = 0;
            });
            events.fire('flame.params.reset', this.flameParams);
        });

        // listen for external updates
        events.on('flame.config.loaded', (config: any) => {
            this.faceGroups = config.faceGroups || {};
            
            // Update face group dropdown with loaded groups from VertexGroups
            if (Object.keys(this.faceGroups).length > 0) {
                const options = Object.entries(this.faceGroups).map(([key, faceIndices]) => ({
                    v: key,
                    t: `${key.replace(/_/g, ' ')} (${(faceIndices as number[]).length} faces)`
                }));
                
                faceGroupSelect.options = options;
                console.log(`Updated face group dropdown with ${options.length} groups from VertexGroups:`, Object.keys(this.faceGroups));
            } else {
                console.log('No face groups found in FLAME config, keeping default groups');
            }
        });

        events.on('flame.params.loaded', (params: number[]) => {
            this.flameParams = [...params];
            this.paramInputs.forEach((input, index) => {
                if (index < params.length) {
                    input.value = params[index];
                }
            });
        });

        // tooltips
        tooltips.register(selectGroupButton, localize('flame.tooltip.selectGroup'), 'bottom');
        tooltips.register(unselectGroupButton, localize('flame.tooltip.unselectGroup'), 'bottom');
        tooltips.register(selectFaceButton, localize('flame.tooltip.selectFace'), 'bottom');
        tooltips.register(unselectFaceButton, localize('flame.tooltip.unselectFace'), 'bottom');
        tooltips.register(clearSelectionButton, localize('flame.tooltip.clearSelection'), 'bottom');
        tooltips.register(resetParamsButton, localize('flame.tooltip.resetParams'), 'bottom');

        // handle panel visibility
        const setVisible = (visible: boolean) => {
            if (visible === this.hidden) {
                this.hidden = !visible;
                events.fire('flamePanel.visible', visible);
            }
        };

        events.function('flamePanel.visible', () => {
            return !this.hidden;
        });

        events.on('flamePanel.setVisible', (visible: boolean) => {
            setVisible(visible);
        });

        events.on('flamePanel.toggleVisible', () => {
            setVisible(this.hidden);
        });

        // hide when other panels are shown
        events.on('colorPanel.visible', (visible: boolean) => {
            if (visible) {
                setVisible(false);
            }
        });

        events.on('viewPanel.visible', (visible: boolean) => {
            if (visible) {
                setVisible(false);
            }
        });
    }

    // public methods for external access
    getSelectedFaces(): number[] {
        const flameManager = (window as any).flameManager;
        return flameManager ? flameManager.getSelectedFaces() : [];
    }

    getFlameParams(): number[] {
        return [...this.flameParams];
    }

    setFaceGroups(faceGroups: { [key: string]: number[] }) {
        this.faceGroups = faceGroups;
    }
}

export { FlamePanel }; 