/* A planar texture mesh. All joint and vertex coordinates are measured in the
   paintings. The seven bones live in two independent shoulder/elbow/wrist chains
   and a torso pivot. No pose images are swapped during the animation. */
(function (FF) {
  'use strict';
  const T = THREE;
  const clamp = T.MathUtils.clamp;
  const mix = T.MathUtils.lerp;
  const loader = new T.TextureLoader();

  function paint(path) {
    const texture = loader.load('assets/chars/explorer/' + path + '.webp');
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.userData.keep = true;
    return new T.MeshBasicMaterial({
      map: texture, side: T.DoubleSide, transparent: true, alphaTest: .015,
      depthTest: false, depthWrite: false, toneMapped: false
    });
  }

  const torsoPaint = paint('torso');
  const armPaint = paint('reach');
  const S = { x: 399, y: 445 }, E = { x: 492, y: 445 }, W = { x: 559, y: 375 }, H = { x: 609, y: 337 };
  const stations = [
    // Start/end texture coordinates across the sleeve, cuff, forearm, and hand.
    // Weights progress from the shoulder through the elbow and the wrist.
    [[400, 409], [400, 523], [1, 0, 0]],
    [[425, 407], [425, 518], [1, 0, 0]],
    [[450, 399], [454, 510], [.97, .03, 0]],
    [[470, 389], [479, 510], [.80, .20, 0]],
    [[491, 389], [505, 505], [.52, .48, 0]],
    [[504, 391], [523, 491], [.23, .77, 0]],
    [[519, 379], [544, 458], [.03, .97, 0]],
    [[533, 365], [558, 438], [0, 1, 0]],
    [[545, 353], [571, 411], [0, .87, .13]],
    [[551, 337], [589, 398], [0, .50, .50]],
    [[545, 312], [609, 388], [0, .14, .86]],
    [[545, 270], [648, 381], [0, 0, 1]],
    [[594, 254], [688, 363], [0, 0, 1]],
    [[626, 251], [703, 340], [0, 0, 1]],
    [[666, 255], [710, 320], [0, 0, 1]]
  ];
  const columns = 8;
  const vertices = [], uvs = [], indices = [], weights = [], joints = [];
  stations.forEach(([a, b, w], row) => {
    for (let col = 0; col <= columns; col++) {
      const x = mix(a[0], b[0], col / columns), y = mix(a[1], b[1], col / columns);
      vertices.push(x - S.x, S.y - y, 0);
      uvs.push(x / 720, 1 - y / 658);
      joints.push(0, 1, 2, 0);
      weights.push(...w, 0);
      if (row && col) {
        const i = row * (columns + 1) + col;
        indices.push(i - columns - 2, i - columns - 1, i, i - columns - 2, i, i - 1);
      }
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const vector = (a, b) => ({ x: b.x - a.x, y: b.y - a.y });
  const linkA = vector(S, E), linkB = vector(E, W), linkC = vector(W, H);
  const lenA = Math.hypot(linkA.x, linkA.y), lenB = Math.hypot(linkB.x, linkB.y), lenC = Math.hypot(linkC.x, linkC.y);
  const angleA = Math.atan2(linkA.y, linkA.x), angleB = Math.atan2(linkB.y, linkB.x), angleC = Math.atan2(linkC.y, linkC.x);
  const degrees = Math.PI / 180;

  function arm(root, side) {
    const socket = new T.Group();
    socket.position.set(side > 0 ? 423 : 153, -450, side > 0 ? 2 : 1);
    socket.scale.x = side;
    root.add(socket);
    const shoulder = new T.Bone(), elbow = new T.Bone(), wrist = new T.Bone();
    const tag = side > 0 ? 'right' : 'left';
    shoulder.name = tag + '.shoulder';
    elbow.name = tag + '.elbow';
    wrist.name = tag + '.wrist';
    elbow.position.set(linkA.x, -linkA.y, 0);
    wrist.position.set(linkB.x, -linkB.y, 0);
    socket.add(shoulder);
    shoulder.add(elbow);
    elbow.add(wrist);
    socket.updateWorldMatrix(true, true);
    const mesh = new T.SkinnedMesh(geometry, armPaint);
    mesh.name = tag + '.painted-arm';
    mesh.renderOrder = side > 0 ? 43 : 42;
    mesh.frustumCulled = false;
    socket.add(mesh);
    mesh.updateWorldMatrix(true, true);
    mesh.bind(new T.Skeleton([shoulder, elbow, wrist]), mesh.matrixWorld);
    mesh.normalizeSkinWeights();
    return { side, socket, shoulder, elbow, wrist };
  }

  function solve(arm, targetX, targetY, palm) {
    const x = arm.side * (targetX - arm.socket.position.x);
    const y = targetY + arm.socket.position.y;
    const wristX = x - Math.cos(palm) * lenC;
    const wristY = y - Math.sin(palm) * lenC;
    const distance = clamp(Math.hypot(wristX, wristY), 21, lenA + lenB - 3);
    const bearing = Math.atan2(wristY, wristX);
    const bend = Math.acos(clamp((lenA ** 2 + distance ** 2 - lenB ** 2) / (2 * lenA * distance), -1, 1));
    const upper = bearing + bend;
    const fore = Math.atan2(Math.sin(bearing) * distance - lenA * Math.sin(upper),
      Math.cos(bearing) * distance - lenA * Math.cos(upper));
    const shoulderRotation = angleA - upper;
    const elbowRotation = angleB - fore - shoulderRotation;
    arm.shoulder.rotation.z = shoulderRotation;
    arm.elbow.rotation.z = elbowRotation;
    arm.wrist.rotation.z = angleC - palm - elbowRotation - shoulderRotation;
  }

  class ExplorerRig {
    constructor() {
      this.root = new T.Group();
      this.root.name = 'Painted explorer skeletal rig';
      this.root.visible = false;
      FF.three.hud.add(this.root);
      this.waist = new T.Bone();
      this.waist.name = 'torso';
      this.root.add(this.waist);
      const shirt = new T.Mesh(new T.PlaneGeometry(434, 347), torsoPaint);
      shirt.name = 'Painted expedition jacket';
      shirt.position.set(288, -551, 0);
      shirt.renderOrder = 41;
      this.waist.add(shirt);
      this.arms = [arm(this.waist, -1), arm(this.waist, 1)];
    }

    place(x, y, sx, sy, roll, twist = 0) {
      this.root.position.set(x, -y, 399);
      this.root.rotation.z = -roll * degrees;
      this.root.scale.set(sx, sy, 1);
      this.waist.position.set(-288, 693, 0);
      this.waist.rotation.z = -twist * degrees;
    }

    pose(explorer, wave) {
      const [left, right] = this.arms;
      const pace = explorer.t;
      const holdX = 364 - explorer.brace * 14, holdY = 590 + explorer.brace * 17;
      const breath = Math.sin(pace * 3.8) * 4;
      const lift = explorer.entry * 13;
      solve(left, 212 + explorer.brace * 15, 567 + breath + lift, -1.97 + explorer.brace * .1);
      let x = mix(holdX, 534, wave), y = mix(holdY + breath + lift, 417, wave);
      let palm = mix(-2.2, -.78 + Math.sin(pace * 22) * .33, wave);
      if (explorer.target && explorer.reach > 0) {
        const local = this.waist.worldToLocal(new T.Vector3(explorer.target.x, -explorer.target.y, 400));
        x = mix(holdX, local.x, explorer.reach);
        y = mix(holdY, -local.y, explorer.reach);
        palm = mix(-2.2, -.83 + explorer.wrist * .24, explorer.reach);
      }
      solve(right, x, y, palm);
    }
  }

  FF.ExplorerRig = ExplorerRig;
})(window.FF);
