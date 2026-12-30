import React from "react";
import { Position } from "@xyflow/react";

import { CLASSPREFIX as eccgui } from "../../../configuration/constants";
import { ReactFlowVersions } from "../versionsupport";

import { HandleDefault } from "./HandleDefault";
import { HANDLE_INSERT_PREVIEW_ID, HandleInsertZoneState } from "./handleInsertion";

export interface HandleInsertZoneProps extends Pick<HandleInsertZoneState, "positions" | "hoveredPosition"> {
    /** Number of handles that are displayed on the left side of the node. */
    handleCount: number;
    /** Color of the insert buttons, by default they use the border color of the node. */
    color?: string;
}

/**
 * Displays buttons between the left handles of a node, to insert a dragged connection there.
 * It is rendered by `NodeContent`. Use `useHandleInsertion` to control it.
 */
export const HandleInsertZone = ({ positions, hoveredPosition, handleCount, color }: HandleInsertZoneProps) => {
    const isHovered = hoveredPosition !== undefined;
    const handleSpacing = 100 / (handleCount + 1);
    const positionTop = (position: number) => `${handleSpacing * (position + 0.5)}%`;

    return (
        <>
            <div
                className={
                    `${eccgui}-graphviz__insertzone` + (isHovered ? ` ${eccgui}-graphviz__insertzone--hovered` : "")
                }
                style={{ color }}
                aria-hidden="true"
            >
                {positions.map((position) => (
                    <div
                        key={position}
                        className={
                            `${eccgui}-graphviz__insertzone__position` +
                            (position === hoveredPosition ? ` ${eccgui}-graphviz__insertzone__position--hovered` : "")
                        }
                        style={{ top: positionTop(position), height: `${handleSpacing}%` }}
                        data-insert-position={position}
                    />
                ))}
            </div>
            {isHovered && (
                <HandleDefault
                    flowVersion={ReactFlowVersions.V12}
                    id={HANDLE_INSERT_PREVIEW_ID}
                    type="target"
                    position={Position.Left}
                    style={{ top: positionTop(hoveredPosition) }}
                    data-insert-preview=""
                />
            )}
        </>
    );
};
