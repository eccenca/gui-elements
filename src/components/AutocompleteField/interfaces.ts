export interface SuggestFieldItemRendererModifierProps {
    /**
     * Unique ID of the option, used for accessibility.
     * Set it on the element with the `option` role, the input field references the active option by it via `aria-activedescendant`.
     */
    id?: string;
    active: boolean;
    disabled?: boolean;
    // The width styles that should be given to the rendered option items
    styleWidth?: IElementWidth;
    highlightingEnabled: boolean;
}

interface IElementWidth {
    minWidth: string;
    maxWidth: string;
}
