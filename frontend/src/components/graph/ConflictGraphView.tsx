import { useEffect, useRef } from "react";
import cytoscape, { type Core } from "cytoscape";
import type { CourseNode, GraphEdge } from "../../api/types";
import { slotColor } from "../../utils/slots";

export type GraphLayout = "cose" | "circle" | "concentric";

interface Props {
  nodes: CourseNode[];
  edges: GraphEdge[];
  colors: Record<string, number>;
  activeNode?: string | null;
  layout?: GraphLayout;
  onNodeClick?: (code: string) => void;
}

const UNCOLORED = "#d5d9e1";

export default function ConflictGraphView({ nodes, edges, colors, activeNode, layout = "cose", onNodeClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const clickRef = useRef(onNodeClick);
  clickRef.current = onNodeClick;

  useEffect(() => {
    if (!containerRef.current) return;

    const maxStudents = Math.max(1, ...nodes.map((n) => n.students));
    const maxWeight = Math.max(1, ...edges.map((e) => e.weight));

    const cy = cytoscape({
      container: containerRef.current,
      elements: [
        ...nodes.map((n) => ({ data: { id: n.code, label: n.code, students: n.students, bg: UNCOLORED } })),
        ...edges.map((e) => ({ data: { id: `${e.source}__${e.target}`, source: e.source, target: e.target, weight: e.weight } })),
      ],
      style: [
        {
          selector: "node",
          style: {
            "background-color": "data(bg)",
            label: "data(label)",
            width: `mapData(students, 0, ${maxStudents}, 18, 44)`,
            height: `mapData(students, 0, ${maxStudents}, 18, 44)`,
            "font-size": 9,
            "font-weight": 600,
            color: "#3b4250",
            "text-valign": "bottom",
            "text-margin-y": 4,
            "border-width": 2,
            "border-color": "#ffffff",
            "transition-property": "background-color, border-width, border-color, opacity",
            "transition-duration": 250,
          },
        },
        {
          selector: "edge",
          style: {
            width: `mapData(weight, 1, ${maxWeight}, 0.6, 4)`,
            "line-color": "#c3c9d4",
            opacity: 0.55,
            "curve-style": "haystack",
          },
        },
        { selector: ".faded", style: { opacity: 0.18 } },
        { selector: "node.neighbor", style: { "border-color": "#8f1219", "border-width": 3, opacity: 1 } },
        {
          selector: "node.active",
          style: { "border-color": "#141b2d", "border-width": 5, "z-index": 10, "font-size": 11, color: "#141b2d", opacity: 1 },
        },
        { selector: "edge.active-edge", style: { "line-color": "#8f1219", opacity: 0.9, width: 2.5 } },
      ],
      layout:
        layout === "cose"
          ? { name: "cose", animate: false, nodeRepulsion: () => 9000, idealEdgeLength: () => 90, padding: 24 }
          : layout === "concentric"
            ? { name: "concentric", concentric: (n: cytoscape.NodeSingular) => n.degree(false), levelWidth: () => 3, padding: 24 }
            : { name: "circle", padding: 24 },
      minZoom: 0.2,
      maxZoom: 3,
      wheelSensitivity: 0.25,
    });

    cy.on("tap", "node", (evt) => clickRef.current?.(evt.target.id()));
    cyRef.current = cy;
    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [nodes, edges, layout]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.batch(() => {
      cy.nodes().forEach((node) => {
        const slot = colors[node.id()];
        node.data("bg", slot === undefined ? UNCOLORED : slotColor(slot));
      });
      cy.elements().removeClass("active neighbor faded active-edge");
      if (activeNode) {
        const active = cy.getElementById(activeNode);
        if (active.nonempty()) {
          const hood = active.closedNeighborhood();
          cy.elements().not(hood).addClass("faded");
          active.addClass("active");
          active.neighborhood("node").addClass("neighbor");
          active.connectedEdges().addClass("active-edge");
        }
      }
    });
  }, [colors, activeNode, nodes, edges, layout]);

  return <div ref={containerRef} className="graph-canvas" />;
}
