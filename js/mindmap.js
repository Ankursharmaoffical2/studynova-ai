/**
 * StudyNova AI - Interactive Canvas Mind Map Generator
 * Supports pan, zoom, click-to-expand, glowing neon Bezier edges, node inspector & export
 */

class StudyMindMap {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    
    this.root = null;
    this.nodes = [];
    this.selectedNode = null;
    
    // Camera state
    this.panX = 0;
    this.panY = 0;
    this.zoom = 1.0;
    this.isDragging = false;
    this.dragStartX = 0;
    this.dragStartY = 0;

    this.initEvents();
  }

  loadTree(treeData) {
    this.root = JSON.parse(JSON.stringify(treeData.root));
    this.layoutTree();
    this.resetCamera();
    this.render();
  }

  resetCamera() {
    if (!this.canvas) return;
    this.panX = this.canvas.width / 4;
    this.panY = this.canvas.height / 2;
    this.zoom = 1.0;
  }

  initEvents() {
    if (!this.canvas) return;

    window.addEventListener('resize', () => this.resizeCanvas());
    this.resizeCanvas();

    // Mouse drag for pan
    this.canvas.addEventListener('mousedown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // Check if clicking a node
      const clicked = this.findNodeAt(mouseX, mouseY);
      if (clicked) {
        this.selectedNode = clicked;
        if (window.onMindMapNodeSelect) {
          window.onMindMapNodeSelect(clicked);
        }
        if (window.soundEngine) window.soundEngine.playClick();
        this.render();
        return;
      }

      this.isDragging = true;
      this.dragStartX = mouseX - this.panX;
      this.dragStartY = mouseY - this.panY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const rect = this.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      this.panX = mouseX - this.dragStartX;
      this.panY = mouseY - this.dragStartY;
      this.render();
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    // Zoom on wheel
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const newZoom = Math.max(0.4, Math.min(2.5, this.zoom * zoomFactor));

      const rect = this.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // Zoom towards mouse
      this.panX = mouseX - (mouseX - this.panX) * (newZoom / this.zoom);
      this.panY = mouseY - (mouseY - this.panY) * (newZoom / this.zoom);
      this.zoom = newZoom;

      this.render();
    }, { passive: false });
  }

  resizeCanvas() {
    if (!this.canvas || !this.canvas.parentElement) return;
    this.canvas.width = this.canvas.parentElement.clientWidth;
    this.canvas.height = this.canvas.parentElement.clientHeight || 520;
    this.render();
  }

  // Tree hierarchical layout computation
  layoutTree() {
    if (!this.root) return;
    this.nodes = [];

    const levelDistance = 240;
    const siblingDistance = 70;

    let leafCounter = 0;

    const assignPositions = (node, depth = 0) => {
      node.depth = depth;
      node.x = depth * levelDistance;

      if (!node.children || node.children.length === 0) {
        node.y = leafCounter * siblingDistance;
        leafCounter++;
      } else {
        node.children.forEach(child => assignPositions(child, depth + 1));
        const first = node.children[0].y;
        const last = node.children[node.children.length - 1].y;
        node.y = (first + last) / 2;
      }

      this.nodes.push(node);
    };

    assignPositions(this.root, 0);

    // Center tree vertically relative to root
    const rootY = this.root.y;
    this.nodes.forEach(n => {
      n.y -= rootY;
    });
  }

  findNodeAt(screenX, screenY) {
    // Transform screen coords to world coords
    const worldX = (screenX - this.panX) / this.zoom;
    const worldY = (screenY - this.panY) / this.zoom;

    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const node = this.nodes[i];
      const width = node.depth === 0 ? 180 : 160;
      const height = node.depth === 0 ? 50 : 40;
      if (
        worldX >= node.x - width / 2 &&
        worldX <= node.x + width / 2 &&
        worldY >= node.y - height / 2 &&
        worldY <= node.y + height / 2
      ) {
        return node;
      }
    }
    return null;
  }

  render() {
    if (!this.canvas || !this.ctx || !this.root) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Save transform
    ctx.save();
    ctx.translate(this.panX, this.panY);
    ctx.scale(this.zoom, this.zoom);

    // 1. Draw glowing Bezier edges
    const drawEdges = (node) => {
      if (!node.children) return;
      node.children.forEach(child => {
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);

        const cp1x = node.x + (child.x - node.x) * 0.5;
        const cp1y = node.y;
        const cp2x = node.x + (child.x - node.x) * 0.5;
        const cp2y = child.y;

        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, child.x, child.y);

        // Edge styling
        ctx.lineWidth = node.depth === 0 ? 3 : 2;
        const grad = ctx.createLinearGradient(node.x, node.y, child.x, child.y);
        grad.addColorStop(0, 'rgba(168, 85, 247, 0.7)');
        grad.addColorStop(1, 'rgba(6, 182, 212, 0.7)');
        ctx.strokeStyle = grad;
        ctx.shadowColor = 'rgba(168, 85, 247, 0.4)';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;

        drawEdges(child);
      });
    };
    drawEdges(this.root);

    // 2. Draw Nodes
    this.nodes.forEach(node => {
      const isSelected = this.selectedNode && this.selectedNode.id === node.id;
      const isRoot = node.depth === 0;
      const width = isRoot ? 180 : 160;
      const height = isRoot ? 48 : 38;
      const x = node.x - width / 2;
      const y = node.y - height / 2;
      const radius = 10;

      // Glow shadow for selected or root
      if (isSelected) {
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 20;
      } else if (isRoot) {
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 16;
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 6;
      }

      // Rounded rect
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);

      // Background fill
      if (isRoot) {
        ctx.fillStyle = '#1e1b4b';
      } else if (node.depth === 1) {
        ctx.fillStyle = '#131c38';
      } else {
        ctx.fillStyle = '#0f172a';
      }
      ctx.fill();

      // Border stroke
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      ctx.strokeStyle = isSelected
        ? '#22d3ee'
        : isRoot
        ? '#a855f7'
        : node.depth === 1
        ? 'rgba(139, 92, 246, 0.4)'
        : 'rgba(255, 255, 255, 0.15)';
      ctx.stroke();

      ctx.shadowBlur = 0; // reset shadow

      // Label text
      ctx.fillStyle = isSelected ? '#38bdf8' : '#f8fafc';
      ctx.font = isRoot
        ? 'bold 13px Outfit, sans-serif'
        : '12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Truncate if long
      let text = node.label;
      if (text.length > 24) text = text.substring(0, 22) + '...';
      ctx.fillText(text, node.x, node.y);
    });

    ctx.restore();
  }

  // Add child node to current selected
  addChildToSelected(label) {
    if (!this.selectedNode) return;
    if (!this.selectedNode.children) {
      this.selectedNode.children = [];
    }
    const newId = 'custom-' + Date.now();
    this.selectedNode.children.push({
      id: newId,
      label: label || 'New Concept',
      category: 'leaf',
      children: []
    });

    this.layoutTree();
    this.render();
  }

  // Export current canvas view to image
  exportPNG() {
    if (!this.canvas) return;
    const dataURL = this.canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `StudyNova-MindMap-${Date.now()}.png`;
    link.href = dataURL;
    link.click();
  }
}

window.StudyMindMap = StudyMindMap;
