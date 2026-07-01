/**
 * three-handler.js — Three.js Orchestration layer
 * ExamSeat Pro | 3D Premium Visuals
 */

'use strict';

const ThreeManager = {
  bgScene: null,
  roomViewer: null,

  initBackground() {
    if (this.bgScene) return;
    const container = document.getElementById('three-bg-container');
    if (!container) return;

    this.bgScene = new ThreeBgScene(container);
    this.bgScene.init();
  },

  initRoomViewer(containerId, examId, roomId, data) {
    if (this.roomViewer) {
      this.roomViewer.destroy();
    }
    const container = document.getElementById(containerId);
    if (!container) return;

    this.roomViewer = new ThreeRoomViewer(container, examId, roomId, data);
    this.roomViewer.init();
  },

  updateTheme() {
    if (this.bgScene) this.bgScene.updateTheme();
    if (this.roomViewer) this.roomViewer.updateTheme();
  }
};

// ============================================================
// 3D FLOATING BACKGROUND SCENE
// ============================================================
class ThreeBgScene {
  constructor(container) {
    this.container = container;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.shapesGroup = null;
    this.animationFrameId = null;
    this.shapes = [];
    this.lights = {};
    
    this.mouseX = 0;
    this.mouseY = 0;
    this.targetMouseX = 0;
    this.targetMouseY = 0;
  }

  init() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0f121d, 0.015);

    // Camera
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    this.camera.position.z = 25;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.container.appendChild(this.renderer.domElement);

    // Shapes Group
    this.shapesGroup = new THREE.Group();
    this.scene.add(this.shapesGroup);

    // Generate Floating 3D Geometries
    this.createShapes();

    // Lighting
    this.setupLighting();

    // Adjust for theme
    this.updateTheme();

    // Event Listeners
    window.addEventListener('resize', this.onResize.bind(this));
    window.addEventListener('mousemove', this.onMouseMove.bind(this));

    // Start loop
    this.animate();
  }

  createShapes() {
    const geometries = [
      new THREE.IcosahedronGeometry(2, 0),
      new THREE.TorusKnotGeometry(1.2, 0.4, 64, 8),
      new THREE.DodecahedronGeometry(1.8, 0),
      new THREE.OctahedronGeometry(1.5, 0),
      new THREE.TetrahedronGeometry(1.4, 0),
      new THREE.IcosahedronGeometry(1, 1)
    ];

    // Colors that look glassmorphic/premium
    const colors = [
      0x3b82f6, // primary blue
      0x10b981, // accent emerald
      0x8b5cf6, // violet
      0xf59e0b, // amber
      0xec4899  // pink
    ];

    const count = 12;
    for (let i = 0; i < count; i++) {
      const geom = geometries[i % geometries.length];
      const color = colors[i % colors.length];

      // Premium Glassmorphic Physical Material
      const material = new THREE.MeshPhysicalMaterial({
        color: color,
        roughness: 0.15,
        metalness: 0.1,
        transmission: 0.6,
        thickness: 1.2,
        transparent: true,
        opacity: 0.85,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        side: THREE.DoubleSide
      });

      const mesh = new THREE.Mesh(geom, material);
      
      // Random coordinates inside container volume
      mesh.position.set(
        (Math.random() - 0.5) * 35,
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 15 - 5
      );

      // Rotation attributes
      mesh.userData = {
        rotSpeedX: (Math.random() - 0.5) * 0.008,
        rotSpeedY: (Math.random() - 0.5) * 0.008,
        rotSpeedZ: (Math.random() - 0.5) * 0.005,
        floatSpeed: Math.random() * 0.005 + 0.002,
        floatOffset: Math.random() * Math.PI * 2,
        initialY: mesh.position.y
      };

      this.shapesGroup.add(mesh);
      this.shapes.push(mesh);
    }

    // Add starry background particles (floating dust)
    const particleGeo = new THREE.BufferGeometry();
    const particleCount = 100;
    const posArray = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i++) {
      posArray[i] = (Math.random() - 0.5) * 60;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    
    const particleMat = new THREE.PointsMaterial({
      size: 0.12,
      color: 0xffffff,
      transparent: true,
      opacity: 0.4
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    this.scene.add(particles);
    this.particles = particles;
  }

  setupLighting() {
    this.lights.ambient = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(this.lights.ambient);

    // Dynamic color shifting lights
    this.lights.pointLight1 = new THREE.PointLight(0x4361ee, 10, 40);
    this.lights.pointLight1.position.set(10, 10, 10);
    this.scene.add(this.lights.pointLight1);

    this.lights.pointLight2 = new THREE.PointLight(0x4cc9f0, 8, 40);
    this.lights.pointLight2.position.set(-10, -10, 10);
    this.scene.add(this.lights.pointLight2);

    this.lights.dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    this.lights.dirLight.position.set(0, 15, 10);
    this.scene.add(this.lights.dirLight);
  }

  onMouseMove(e) {
    this.targetMouseX = (e.clientX / window.innerWidth - 0.5) * 4;
    this.targetMouseY = (0.5 - e.clientY / window.innerHeight) * 4;
  }

  onResize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  updateTheme() {
    const isDark = document.body.classList.contains('theme-dark');
    if (isDark) {
      this.scene.fog.color.setHex(0x0a0c14);
      this.lights.ambient.color.setHex(0x3a4b6e);
      this.lights.ambient.intensity = 0.25;
      this.lights.dirLight.intensity = 0.8;
      this.lights.pointLight1.color.setHex(0x5b21b6); // Purple
      this.lights.pointLight2.color.setHex(0x1e3a8a); // Blue
    } else {
      this.scene.fog.color.setHex(0xeef2f7);
      this.lights.ambient.color.setHex(0xffffff);
      this.lights.ambient.intensity = 0.65;
      this.lights.dirLight.intensity = 1.4;
      this.lights.pointLight1.color.setHex(0x3b82f6); // Light Blue
      this.lights.pointLight2.color.setHex(0x10b981); // Emerald
    }
  }

  animate() {
    this.animationFrameId = requestAnimationFrame(this.animate.bind(this));

    // Smooth lerp mouse parallax
    this.mouseX += (this.targetMouseX - this.mouseX) * 0.05;
    this.mouseY += (this.targetMouseY - this.mouseY) * 0.05;

    this.shapesGroup.rotation.y = this.mouseX * 0.15;
    this.shapesGroup.rotation.x = this.mouseY * 0.15;

    // Animate shapes
    const time = Date.now() * 0.001;
    this.shapes.forEach((mesh) => {
      mesh.rotation.x += mesh.userData.rotSpeedX;
      mesh.rotation.y += mesh.userData.rotSpeedY;
      mesh.rotation.z += mesh.userData.rotSpeedZ;

      // Floating wave animation
      mesh.position.y = mesh.userData.initialY + Math.sin(time * 0.5 + mesh.userData.floatOffset) * 1.5;
    });

    if (this.particles) {
      this.particles.rotation.y = time * 0.02;
    }

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('mousemove', this.onMouseMove);
    if (this.renderer && this.renderer.domElement) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

// ============================================================
// 3D INTERACTIVE CLASSROOM ROOM VIEWER
// ============================================================
class ThreeRoomViewer {
  constructor(container, examId, roomId, data) {
    this.container = container;
    this.examId = examId;
    this.roomId = roomId;
    this.data = data; // [{ studentId, row, col, seatNo }]

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.animationFrameId = null;
    
    this.desks = []; // list of interactive desk group meshes
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.hoveredDesk = null;

    // Camera auto-tour settings
    this.isTouring = false;
    this.tourAngle = 0;
    this.tourRadius = 25;
    this.tourSpeed = 0.003;
    
    // Bounds config
    this.spacingX = 2.4; // space between columns
    this.spacingZ = 2.8; // space between rows
  }

  init() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight || 500;
    const room = State.getRoom(this.roomId);
    if (!room) return;

    this.roomData = room;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f121d);

    // Camera
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    this.setInitialCameraPosition();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Controls
    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05; // don't go under floor
    this.controls.minDistance = 4;
    this.controls.maxDistance = 80;
    
    // Set target to center of classroom
    const cols = room.cols;
    const rows = room.rows;
    const offsetX = (cols - 1) * this.spacingX / 2;
    const offsetZ = (rows - 1) * this.spacingZ / 2;
    this.controls.target.set(0, 0.5, -0.5);

    // Build room objects
    this.buildClassroom();

    // Lighting
    this.setupLighting();

    // Theme sync
    this.updateTheme();

    // Handlers
    this.onResizeBound = this.onResize.bind(this);
    this.onMouseMoveBound = this.onMouseMove.bind(this);
    this.onClickBound = this.onClick.bind(this);

    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('mousemove', this.onMouseMoveBound);
    this.renderer.domElement.addEventListener('click', this.onClickBound);

    // If user starts manipulating scene, stop auto-tour
    this.controls.addEventListener('start', () => {
      if (this.isTouring) {
        this.setTourState(false);
      }
    });

    // Start loop
    this.animate();
  }

  setInitialCameraPosition() {
    const rows = this.roomData.rows;
    const cols = this.roomData.cols;
    const totalDist = Math.max(rows * this.spacingZ, cols * this.spacingX);
    this.camera.position.set(0, totalDist * 1.2, totalDist * 1.5);
  }

  setupLighting() {
    // Soft ambient
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(this.ambientLight);

    // Overhead white spotlights
    this.spotLight = new THREE.SpotLight(0xffffff, 1.5);
    this.spotLight.position.set(0, 18, 5);
    this.spotLight.angle = Math.PI / 3;
    this.spotLight.penumbra = 0.8;
    this.spotLight.castShadow = true;
    this.spotLight.shadow.mapSize.width = 1024;
    this.spotLight.shadow.mapSize.height = 1024;
    this.scene.add(this.spotLight);

    // Warm helper lights
    this.pointLight = new THREE.PointLight(0xffe6a7, 0.6, 50);
    this.pointLight.position.set(0, 8, -5);
    this.scene.add(this.pointLight);
  }

  buildClassroom() {
    const rows = this.roomData.rows;
    const cols = this.roomData.cols;

    const offsetX = (cols - 1) * this.spacingX / 2;
    const offsetZ = (rows - 1) * this.spacingZ / 2;

    // 1. Floor Plane with grid
    const floorGeo = new THREE.PlaneGeometry(cols * this.spacingX + 6, rows * this.spacingZ + 8);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x181b28,
      roughness: 0.65,
      metalness: 0.2
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.floor = floor;

    // Visual grid helper
    this.grid = new THREE.GridHelper(
      Math.max(cols * this.spacingX + 6, rows * this.spacingZ + 8),
      20,
      0x3b82f6,
      0x23293f
    );
    this.grid.position.y = 0.01; // slightly above floor
    this.scene.add(this.grid);

    // 2. Whiteboard at the front
    const boardGroup = new THREE.Group();
    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(7, 2.5, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.5 })
    );
    boardFrame.castShadow = true;
    boardGroup.add(boardFrame);

    const boardSurface = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 2.2, 0.11),
      new THREE.MeshStandardMaterial({ color: 0xf7fafc, roughness: 0.2 }) // clean whiteboard
    );
    boardSurface.position.z = 0.01;
    boardGroup.add(boardSurface);

    // Blackboard banner text (canvas texture)
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 512;
    boardCanvas.height = 128;
    const ctx = boardCanvas.getContext('2d');
    ctx.fillStyle = '#f7fafc';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#1a202c';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const exam = State.getExam(this.examId);
    const subjectTitle = exam ? exam.subject : 'EXAMINATION HALL';
    ctx.fillText(subjectTitle, 256, 45);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#4a5568';
    ctx.fillText(`Room: ${this.roomData.number} | Seats: ${rows*cols}`, 256, 85);

    const texture = new THREE.CanvasTexture(boardCanvas);
    const textMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    const textMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.55), textMat);
    textMesh.position.set(0, 0, 0.07);
    boardGroup.add(textMesh);

    // Position board at the front
    boardGroup.position.set(0, 2.0, -offsetZ - 3.2);
    this.scene.add(boardGroup);

    // 3. Teacher Desk / Podium at the front
    const podiumGroup = new THREE.Group();
    const podiumBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.0, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x4a3b32, roughness: 0.8 }) // wood podium
    );
    podiumBody.position.y = 0.5;
    podiumBody.castShadow = true;
    podiumBody.receiveShadow = true;
    podiumGroup.add(podiumBody);

    const laptop = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.05, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xd2d6dc, metalness: 0.8, roughness: 0.2 })
    );
    laptop.position.set(0, 1.025, 0.05);
    podiumGroup.add(laptop);

    podiumGroup.position.set(0, 0, -offsetZ - 1.8);
    this.scene.add(podiumGroup);

    // 4. Generate Student Desk & Chairs
    this.data.forEach((seat) => {
      const x = seat.col * this.spacingX - offsetX;
      const z = seat.row * this.spacingZ - offsetZ;

      const deskGroup = this.createDeskChairMesh(seat);
      deskGroup.position.set(x, 0, z);
      
      this.scene.add(deskGroup);
      this.desks.push(deskGroup);
    });
  }

  createDeskChairMesh(seat) {
    const group = new THREE.Group();
    group.userData = { seatInfo: seat };

    const student = seat.studentId ? State.getStudent(seat.studentId) : null;
    const isOccupied = !!student;
    
    // Choose theme colors
    let seatColorVal = 0x888888; // Default Empty Grey
    let opacity = 0.35;
    let plasticColor = 0xa0aec0;

    if (isOccupied) {
      // Find course background color string (e.g. "rgba(108,99,255,1)")
      const colorStr = getCourseBg(student.course, 1);
      // Convert rgba to hex number for Three.js
      const rgba = colorStr.match(/\d+/g);
      if (rgba && rgba.length >= 3) {
        seatColorVal = (parseInt(rgba[0]) << 16) + (parseInt(rgba[1]) << 8) + parseInt(rgba[2]);
      }
      opacity = 0.95;
      plasticColor = seatColorVal;
    }

    const deskMat = new THREE.MeshStandardMaterial({
      color: isOccupied ? 0xe2e8f0 : 0x4a5568, // table top color
      roughness: 0.4,
      metalness: 0.1
    });

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1a202c, // metal table frame
      metalness: 0.7,
      roughness: 0.3
    });

    const chairMat = new THREE.MeshStandardMaterial({
      color: plasticColor,
      roughness: 0.25,
      metalness: 0.1,
      transparent: !isOccupied,
      opacity: opacity
    });

    // --- Table ---
    // Table Top
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.65), deskMat);
    tableTop.position.set(0, 0.725, 0);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    group.add(tableTop);

    // Table legs
    const legGeo = new THREE.BoxGeometry(0.04, 0.7, 0.04);
    const legCoords = [
      [-0.6, 0.35, -0.28],
      [0.6, 0.35, -0.28],
      [-0.6, 0.35, 0.28],
      [0.6, 0.35, 0.28]
    ];
    legCoords.forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      group.add(leg);
    });

    // --- Chair ---
    const chairGroup = new THREE.Group();
    // Chair base/seat
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.52), chairMat);
    chairSeat.position.set(0, 0.43, 0.48); // slightly pulled back from desk
    chairSeat.castShadow = true;
    chairGroup.add(chairSeat);

    // Chair backrest
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.04), chairMat);
    chairBack.position.set(0, 0.76, 0.72);
    chairBack.rotation.x = 0.08; // slightly tilted back
    chairBack.castShadow = true;
    chairGroup.add(chairBack);

    // Chair legs (metal tubing)
    const chairLegGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8);
    const chairLegCoords = [
      [-0.23, 0.21, 0.25],
      [0.23, 0.21, 0.25],
      [-0.23, 0.21, 0.71],
      [0.23, 0.21, 0.71]
    ];
    chairLegCoords.forEach(([cx, cy, cz]) => {
      const leg = new THREE.Mesh(chairLegGeo, frameMat);
      leg.position.set(cx, cy, cz);
      leg.castShadow = true;
      chairGroup.add(leg);
    });
    group.add(chairGroup);

    // --- Student Avatar Mesh (rendered as a sphere/torso if occupied) ---
    if (isOccupied) {
      const avatarGroup = new THREE.Group();
      // Torso
      const torsoMat = new THREE.MeshStandardMaterial({ color: 0x4a5568, roughness: 0.7 });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 12), torsoMat);
      torso.position.set(0, 0.75, 0.48);
      torso.castShadow = true;
      avatarGroup.add(torso);

      // Head
      const headMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.6 }); // peach skin
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), headMat);
      head.position.set(0, 1.05, 0.48);
      head.castShadow = true;
      avatarGroup.add(head);

      // Little graduation cap (fun project aesthetic!)
      const capGroup = new THREE.Group();
      const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12), new THREE.MeshBasicMaterial({ color: 0x1a202c }));
      capBase.position.set(0, 1.18, 0.48);
      capGroup.add(capBase);

      const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, 0.24), new THREE.MeshBasicMaterial({ color: 0x1a202c }));
      capTop.position.set(0, 1.20, 0.48);
      capTop.rotation.y = Math.PI / 4;
      capGroup.add(capTop);
      avatarGroup.add(capGroup);

      // Add tag model or small papers on desk
      const examPaper = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.005, 0.35),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      examPaper.position.set(-0.2, 0.752, -0.05);
      examPaper.rotation.y = -0.15;
      group.add(examPaper);

      const pen = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.005, 0.12),
        new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
      );
      pen.position.set(-0.02, 0.752, 0.05);
      pen.rotation.x = Math.PI / 2;
      pen.rotation.z = 0.8;
      group.add(pen);

      group.add(avatarGroup);
    }

    // Set interactive target boundaries for hover raycaster detection
    // We add an invisible box encapsulating the desk so hover hits easily
    const interactGeo = new THREE.BoxGeometry(1.4, 1.2, 1.4);
    const interactMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.0,
      visible: false // invisible but raycastable
    });
    const interactBox = new THREE.Mesh(interactGeo, interactMat);
    interactBox.position.set(0, 0.6, 0.3);
    interactBox.userData = { isRaycastTarget: true };
    group.add(interactBox);

    return group;
  }

  onMouseMove(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.checkHover();
  }

  checkHover() {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    
    // Find if pointing to any desk group's interactive target box
    let foundDesk = null;
    for (let i = 0; i < intersects.length; i++) {
      const obj = intersects[i].object;
      if (obj.userData && obj.userData.isRaycastTarget) {
        foundDesk = obj.parent; // parent is the DeskGroup
        break;
      }
    }

    if (foundDesk !== this.hoveredDesk) {
      if (this.hoveredDesk) {
        this.setDeskHighlight(this.hoveredDesk, false);
      }
      this.hoveredDesk = foundDesk;
      if (this.hoveredDesk) {
        this.setDeskHighlight(this.hoveredDesk, true);
        this.updateTooltip(this.hoveredDesk.userData.seatInfo);
      } else {
        this.hideTooltip();
      }
    }
  }

  setDeskHighlight(deskGroup, highlight) {
    const seatInfo = deskGroup.userData.seatInfo;
    const student = seatInfo.studentId ? State.getStudent(seatInfo.studentId) : null;
    
    // Animate height / scale slightly on hover using GSAP for smooth transitions!
    if (highlight) {
      gsap.to(deskGroup.position, { y: 0.15, duration: 0.2, ease: 'power1.out' });
      gsap.to(deskGroup.scale, { x: 1.05, y: 1.05, z: 1.05, duration: 0.2, ease: 'power1.out' });
      
      // If student is seated, make them glow
      if (student) {
        // Find avatar head/torso and make mesh emissive glow slightly
        deskGroup.children.forEach(child => {
          if (child.material && child.material.emissive) {
            gsap.to(child.material.emissive, { r: 0.1, g: 0.1, b: 0.1, duration: 0.2 });
            gsap.to(child.material, { emissiveIntensity: 0.4, duration: 0.2 });
          }
        });
      }
    } else {
      gsap.to(deskGroup.position, { y: 0.0, duration: 0.25, ease: 'power1.out' });
      gsap.to(deskGroup.scale, { x: 1.0, y: 1.0, z: 1.0, duration: 0.25, ease: 'power1.out' });
      
      if (student) {
        deskGroup.children.forEach(child => {
          if (child.material && child.material.emissive) {
            gsap.to(child.material.emissive, { r: 0.0, g: 0.0, b: 0.0, duration: 0.25 });
            gsap.to(child.material, { emissiveIntensity: 0.1, duration: 0.25 });
          }
        });
      }
    }
  }

  updateTooltip(seatInfo) {
    const student = seatInfo.studentId ? State.getStudent(seatInfo.studentId) : null;
    const card = document.getElementById('seating-3d-detail-card');
    if (!card) return;

    if (!student) {
      document.getElementById('detail-student-name').textContent = 'Empty Desk';
      document.getElementById('detail-student-roll').textContent = 'No Student Seated';
      document.getElementById('detail-student-course').textContent = '—';
      document.getElementById('detail-student-year').textContent = '—';
      document.getElementById('detail-student-seat').textContent = `Seat ${seatInfo.seatNo} (${seatInfo.row+1}-${String.fromCharCode(65+seatInfo.col)})`;
    } else {
      document.getElementById('detail-student-name').textContent = student.name;
      document.getElementById('detail-student-roll').textContent = student.roll;
      
      const courseEl = document.getElementById('detail-student-course');
      courseEl.textContent = student.course;
      courseEl.style.backgroundColor = getCourseBg(student.course, 0.16);
      courseEl.style.color = getCourseVar(student.course);
      courseEl.style.borderColor = getCourseVar(student.course);
      
      document.getElementById('detail-student-year').textContent = `Year ${student.year}`;
      document.getElementById('detail-student-seat').textContent = `Seat ${seatInfo.seatNo} (${seatInfo.row+1}-${String.fromCharCode(65+seatInfo.col)})`;
    }
    
    card.classList.remove('hidden');
  }

  hideTooltip() {
    // We don't hide the card immediately unless they click close or we move cursor far away.
    // Let's keep it visible with the last selected student or hide it.
    // If it's a hover, let's keep it open but update content.
  }

  onClickBound(e) {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    
    let clickedDesk = null;
    for (let i = 0; i < intersects.length; i++) {
      const obj = intersects[i].object;
      if (obj.userData && obj.userData.isRaycastTarget) {
        clickedDesk = obj.parent;
        break;
      }
    }

    if (clickedDesk) {
      const info = clickedDesk.userData.seatInfo;
      this.updateTooltip(info);
      
      // Smoothly zoom/fly camera to center on this desk using GSAP!
      const targetPos = clickedDesk.position.clone();
      
      // Camera target interpolation
      gsap.to(this.controls.target, {
        x: targetPos.x,
        y: targetPos.y + 0.6,
        z: targetPos.z + 0.3,
        duration: 0.8,
        ease: 'power2.out',
        onUpdate: () => this.controls.update()
      });

      // Camera position interpolation (zoom in close)
      gsap.to(this.camera.position, {
        x: targetPos.x + 0.5,
        y: targetPos.y + 3.8,
        z: targetPos.z + 3.8,
        duration: 0.8,
        ease: 'power2.out'
      });
    }
  }

  resetCamera() {
    this.setTourState(false);
    
    // Zoom back out to view entire hall
    const room = this.roomData;
    const totalDist = Math.max(room.rows * this.spacingZ, room.cols * this.spacingX);
    
    gsap.to(this.controls.target, {
      x: 0,
      y: 0.5,
      z: -0.5,
      duration: 0.8,
      ease: 'power2.inOut',
      onUpdate: () => this.controls.update()
    });

    gsap.to(this.camera.position, {
      x: 0,
      y: totalDist * 1.2,
      z: totalDist * 1.5,
      duration: 0.8,
      ease: 'power2.inOut'
    });
  }

  setTourState(isPlaying) {
    this.isTouring = isPlaying;
    const tourBtn = document.getElementById('btn-3d-tour');
    if (!tourBtn) return;

    if (this.isTouring) {
      tourBtn.textContent = '⏸️ Pause Auto-Tour';
      tourBtn.classList.add('touring');
      
      // Reset controls target to center
      this.controls.target.set(0, 0.5, -0.5);
      
      // Compute starting angle based on current camera position
      this.tourAngle = Math.atan2(this.camera.position.x, this.camera.position.z);
      const horizontalDist = new THREE.Vector2(this.camera.position.x, this.camera.position.z).length();
      this.tourRadius = horizontalDist || (Math.max(this.roomData.rows * this.spacingZ, this.roomData.cols * this.spacingX) * 1.6);
    } else {
      tourBtn.textContent = '🎥 Play Auto-Tour';
      tourBtn.classList.remove('touring');
    }
  }

  onResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight || 500;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  updateTheme() {
    const isDark = document.body.classList.contains('theme-dark');
    if (isDark) {
      this.scene.background.setHex(0x0a0c16);
      if (this.floor) this.floor.material.color.setHex(0x111420);
      if (this.grid) {
        this.scene.remove(this.grid);
        this.grid = new THREE.GridHelper(40, 24, 0x5b21b6, 0x1e2538); // Glowing violet grid line
        this.grid.position.y = 0.01;
        this.scene.add(this.grid);
      }
      if (this.spotLight) {
        this.spotLight.intensity = 1.6;
        this.spotLight.color.setHex(0xeef2ff);
      }
    } else {
      this.scene.background.setHex(0xf1f5f9);
      if (this.floor) this.floor.material.color.setHex(0xe2e8f0);
      if (this.grid) {
        this.scene.remove(this.grid);
        this.grid = new THREE.GridHelper(40, 24, 0x3b82f6, 0xcbdaf0); // Light blue grid line
        this.grid.position.y = 0.01;
        this.scene.add(this.grid);
      }
      if (this.spotLight) {
        this.spotLight.intensity = 1.3;
        this.spotLight.color.setHex(0xffffff);
      }
    }
  }

  animate() {
    this.animationFrameId = requestAnimationFrame(this.animate.bind(this));

    if (this.isTouring) {
      this.tourAngle += this.tourSpeed;
      
      // Calculate circle coordinates
      const tx = Math.sin(this.tourAngle) * this.tourRadius;
      const tz = Math.cos(this.tourAngle) * this.tourRadius;
      
      // Camera moves in circle
      this.camera.position.x = tx;
      this.camera.position.z = tz;
      // Soft wave up and down in height
      this.camera.position.y = (this.tourRadius * 0.7) + Math.sin(this.tourAngle * 2) * 1.5;
      
      this.controls.update();
    } else {
      this.controls.update();
    }

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    
    window.removeEventListener('resize', this.onResizeBound);
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.removeEventListener('mousemove', this.onMouseMoveBound);
      this.renderer.domElement.removeEventListener('click', this.onClickBound);
      
      if (this.container.contains(this.renderer.domElement)) {
        this.container.removeChild(this.renderer.domElement);
      }
    }

    // Clean up Three.js objects to prevent GPU memory leaks
    this.scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach(mat => mat.dispose());
        } else {
          object.material.dispose();
        }
      }
    });
  }
}
