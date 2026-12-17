import React, { memo } from "react";

import { NodeDefault, NodeDefaultProps } from "./../../../extensions/react-flow/nodes/NodeDefault";

export const StickyNoteNode = memo((node: NodeDefaultProps<unknown>) => {
    const { data, ...otherNodeProps } = node;

    return <NodeDefault {...otherNodeProps} data={{ ...data, minimalShape: data.minimalShape ?? "none" }} />;
});
