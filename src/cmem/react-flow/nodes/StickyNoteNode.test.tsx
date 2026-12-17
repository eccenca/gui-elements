import React from "react";
import { ReactFlowProvider as ReactFlowProviderV9 } from "react-flow-renderer";
import { render, screen } from "@testing-library/react";
import { ReactFlowProvider as ReactFlowProviderV12 } from "@xyflow/react";

import "@testing-library/jest-dom";

import { CLASSPREFIX } from "../../../configuration/constants";
import type { NodeContentProps } from "../../../extensions/react-flow/nodes/NodeContent";

import { StickyNoteNode } from "./StickyNoteNode";

describe.each([
    { version: "v9", Provider: ReactFlowProviderV9 },
    { version: "v12", Provider: ReactFlowProviderV12 },
])("StickyNoteNode with React Flow $version", ({ version, Provider }) => {
    it.each([
        [undefined, "none"],
        ["circular", "circular"],
    ] as const)("renders minimal shape %s as %s without modifying the input", (minimalShape, expectedShape) => {
        const data: NodeContentProps<unknown> & { "data-testid": string } = {
            label: "Note",
            handles: [],
            minimalShape,
            "data-testid": "sticky-note",
        };
        render(
            <Provider>
                <StickyNoteNode id="note" type="stickynote" selected={false} isConnectable={false} data={data} />
            </Provider>,
        );

        expect(screen.getByTestId("sticky-note")).toHaveClass(
            `${CLASSPREFIX}-graphviz__node--${version}`,
            `${CLASSPREFIX}-graphviz__node--minimal-${expectedShape}`,
        );
        expect(data.minimalShape).toBe(minimalShape);
    });
});
