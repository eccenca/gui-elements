import React from "react";
import { Meta, StoryFn } from "@storybook/react";
import {
    Connection,
    Edge,
    Node,
    Position,
    ReactFlowProvider,
    useNodesState,
    useUpdateNodeInternals,
} from "@xyflow/react";

import {
    HandleDefaultProps,
    HandleInsertionContext,
    HandleInsertionRequest,
    HandleInsertZone,
    ReactFlowExtended,
    ReactFlowVersions,
    Tag,
    TagList,
    useHandleInsertion,
} from "./../../../../../index";

interface InsertZoneExampleProps {
    /**
     * `workflow`: an output can have several connections. A connection dragged from an output is always a new one.
     * `linking`: an output has only one connection. A connection dragged from a connected output moves it.
     */
    editor: "workflow" | "linking";
    /** Number of inputs of the first node that are connected at the beginning. */
    connectedInputs: number;
}

/** A connected input, or `undefined` for an empty one. */
type Input = { id: string; source: string } | undefined;
type Inputs = Record<string, Input[]>;

const TARGETS = ["first", "second"];
const INPUTS_OF_SECOND_TARGET = 2;
const UNCONNECTED_SOURCES = 2;

/**
 * Drag a connection from the output of a node to the inputs of another node.
 * Buttons between the inputs are displayed then, drop the connection on one of them to insert it there.
 * Drag the end of an existing connection to move it.
 */
export default {
    title: "Extensions/React Flow/Handle Insert Zone",
    component: HandleInsertZone,
    argTypes: { editor: { control: false } },
} as Meta<typeof HandleInsertZone>;

/** The edges are derived from the inputs, but the canvas needs a callback to use updated edges. */
const ignoreEdgeChanges = () => undefined;

const sourceNode = (id: string, index: number, editor: InsertZoneExampleProps["editor"]): Node => ({
    id,
    type: editor === "workflow" ? "transform" : "sourcepath",
    position: { x: index % 2 ? 0 : 170, y: index * 60 },
    data: {
        label: `Input ${id}`,
        size: "tiny",
        minimalShape: "none",
        handles: [{ type: "source", position: Position.Right, category: "flexible" }],
    },
});

const targetHandles = (count: number): HandleDefaultProps[] =>
    Array.from({ length: count }, (_, index) => ({
        id: `${index}`,
        type: "target",
        position: Position.Left,
        category: "flexible",
    }));

const targetNode = (id: string, inputs: Input[], editor: InsertZoneExampleProps["editor"]): Node => {
    const isWorkflow = editor === "workflow";
    return {
        id,
        type: isWorkflow ? "dataset" : "transformation",
        position: { x: 480, y: 60 + TARGETS.indexOf(id) * 260 },
        data: {
            label: `${isWorkflow ? "Graph" : "Concatenate"} ${TARGETS.indexOf(id) + 1}`,
            iconName: isWorkflow ? "artefact-dataset-eccencadataplatform" : "operation-transform",
            minimalShape: "none",
            adaptHeightForHandleMinCount: 1,
            adaptSizeIncrement: 15,
            content: (
                <TagList>
                    <Tag>{isWorkflow ? "Dataset" : "Transform"}</Tag>
                </TagList>
            ),
            handles: targetHandles(inputs.length + 1),
        },
    };
};

const InsertZoneCanvas = ({ editor, connectedInputs }: InsertZoneExampleProps) => {
    const isWorkflow = editor === "workflow";
    const [sources] = React.useState(() =>
        Array.from({ length: connectedInputs + INPUTS_OF_SECOND_TARGET + UNCONNECTED_SOURCES }, (_, index) =>
            String.fromCharCode(65 + index),
        ),
    );
    const [inputs, setInputs] = React.useState<Inputs>(() => {
        const initialInputs = sources.map((source) => ({ id: source, source }));
        return {
            first: initialInputs.slice(0, connectedInputs),
            second: initialInputs.slice(connectedInputs, connectedInputs + INPUTS_OF_SECOND_TARGET),
        };
    });
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([
        ...sources.map((source, index) => sourceNode(source, index, editor)),
        ...TARGETS.map((target) => targetNode(target, inputs[target], editor)),
    ]);
    const nextEdgeId = React.useRef(0);
    /** The existing edge that is currently dragged. */
    const draggedEdge = React.useRef<Edge | undefined>(undefined);

    React.useEffect(() => {
        setNodes((currentNodes) =>
            currentNodes.map((node) =>
                inputs[node.id] ? { ...node, data: targetNode(node.id, inputs[node.id], editor).data } : node,
            ),
        );
    }, [inputs, setNodes, editor]);

    // React Flow measures handles again only if the size of the node changes
    const updateNodeInternals = useUpdateNodeInternals();
    React.useEffect(() => {
        updateNodeInternals(TARGETS);
    }, [nodes, updateNodeInternals]);

    const edges: Edge[] = TARGETS.flatMap((target) =>
        inputs[target].flatMap((input, index) =>
            input ? [{ ...input, type: "default", target, targetHandle: `${index}` }] : [],
        ),
    );

    /** The connection that is moved by the current drag operation, `undefined` if a new one is added. */
    const movedInput = (source: string): Input =>
        Object.values(inputs)
            .flat()
            .find((input) => (isWorkflow ? input?.id === draggedEdge.current?.id : input?.source === source));

    const getInsertPositions = ({ nodeId, fromNodeId }: HandleInsertionRequest) => {
        const nodeInputs = inputs[nodeId];
        const moved = movedInput(fromNodeId);
        const isUnchanged = (position: number) =>
            !!moved && (nodeInputs[position] === moved || nodeInputs[position - 1] === moved);
        const isBetweenInputs = (position: number) =>
            !!nodeInputs[position] && (position === 0 || !!nodeInputs[position - 1]);
        return nodeInputs.map((_, position) => position).filter((p) => isBetweenInputs(p) && !isUnchanged(p));
    };
    const { store, getInsertionDrop } = useHandleInsertion({ getInsertPositions });

    const changeInputs = (
        source: string,
        change: (inputs: Inputs, input: NonNullable<Input>, moved: Input) => void,
    ) => {
        const moved = movedInput(source);
        const changedInputs: Inputs = { first: [...inputs.first], second: [...inputs.second] };
        change(changedInputs, moved ?? { id: `new-${nextEdgeId.current++}`, source }, moved);
        TARGETS.forEach((target) => {
            // the workflow editor does not keep empty inputs, the rule editors keep them in front of connected ones
            const lastConnected = changedInputs[target].reduce((last, input, index) => (input ? index : last), -1);
            changedInputs[target] = isWorkflow
                ? changedInputs[target].filter(Boolean)
                : changedInputs[target].slice(0, lastConnected + 1);
        });
        setInputs(changedInputs);
    };

    const insert = (source: string, target: string, position: number) =>
        changeInputs(source, (changed, input, moved) => {
            const movedWithinNode = !!moved && changed[target].includes(moved);
            TARGETS.forEach((id) => {
                changed[id] = changed[id].map((current) => (moved && current === moved ? undefined : current));
            });
            changed[target].splice(position, 0, input);
            if (movedWithinNode) {
                const previousPosition = inputs[target].indexOf(moved);
                changed[target].splice(previousPosition < position ? previousPosition : previousPosition + 1, 1);
            }
        });

    const connect = ({ source, target, targetHandle }: Connection) => {
        if (getInsertionDrop()) return;
        const position = Number(targetHandle);
        changeInputs(source, (changed, input, moved) => {
            const replaced = changed[target][position];
            TARGETS.forEach((id) => {
                const swapped = draggedEdge.current && id === target ? replaced : undefined;
                changed[id] = changed[id].map((current) => (moved && current === moved ? swapped : current));
            });
            changed[target][position] = input;
        });
    };

    return (
        <HandleInsertionContext.Provider value={store}>
            <ReactFlowExtended
                flowVersion={ReactFlowVersions.V12}
                configuration={editor}
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={ignoreEdgeChanges}
                onConnect={connect}
                onReconnectStart={(_, edge) => {
                    draggedEdge.current = edge;
                }}
                onReconnect={(_, connection) => connect(connection)}
                onConnectEnd={(_, connection) => {
                    const drop = getInsertionDrop();
                    if (drop?.type === "insert" && connection.fromNode) {
                        insert(connection.fromNode.id, drop.nodeId, drop.position);
                    }
                }}
                onReconnectEnd={() => {
                    draggedEdge.current = undefined;
                }}
                defaultViewport={{ x: 40, y: 40, zoom: 1 }}
            />
        </HandleInsertionContext.Provider>
    );
};

const Template: StoryFn<InsertZoneExampleProps> = (args) => (
    <div style={{ height: "900px" }}>
        <ReactFlowProvider key={args.connectedInputs}>
            <InsertZoneCanvas {...args} />
        </ReactFlowProvider>
    </div>
);

/** An output can have several connections. Dragging from a connected output adds another connection. */
export const WorkflowEditor = Template.bind({});
WorkflowEditor.args = { editor: "workflow", connectedInputs: 4 };

/** An output has only one connection. Dragging from a connected output moves its connection. */
export const RuleEditor = Template.bind({});
RuleEditor.args = { editor: "linking", connectedInputs: 4 };

export const ManyInputs = Template.bind({});
ManyInputs.args = { editor: "workflow", connectedInputs: 10 };
