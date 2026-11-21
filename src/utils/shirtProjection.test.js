import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import * as THREE from 'three'
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { sandboxProducts } from '../data/sandboxProducts.js'
import { CAP_REGION_WIDTH_CM, getCapRegion } from './capProjection.js'
import { clampPlacement, getInitialPlacement } from './productPlacement.js'
import { fromShirtPosition, getShirtRegion, SHIRT_REGION_WIDTH_CM, toShirtPosition } from './shirtProjection.js'

test('front and back positions round-trip through the shirt coordinate system', () => {
  const region = { width: 0.3, top: 0.2, bottom: -0.3 }
  const value = { x: 240, y: 180 }
  const front = toShirtPosition(value, 'front', region)
  const back = toShirtPosition(value, 'back', region)
  assert.equal(front.x, -back.x)
  for (const [point, view] of [[front, 'front'], [back, 'back']]) {
    const restored = fromShirtPosition(point, view, region)
    assert.ok(Math.abs(restored.x - value.x) < 1e-9)
    assert.ok(Math.abs(restored.y - value.y) < 1e-9)
  }
})

test('each T-shirt preset projects embroidery onto the supplied 3D surface', async () => {
  const bytes = await readFile(new URL('../../public/models/sandbox/High+Neck+T-shirt.glb', import.meta.url))
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  const model = (await new GLTFLoader().parseAsync(buffer, '')).scene
  const originalBox = new THREE.Box3().setFromObject(model)
  model.position.sub(originalBox.getCenter(new THREE.Vector3()))
  model.updateMatrixWorld(true)
  const region = getShirtRegion(new THREE.Box3().setFromObject(model))
  const product = sandboxProducts.tshirt
  const raycaster = new THREE.Raycaster()

  for (const [name, placement] of Object.entries(product.placements)) {
    const value = getInitialPlacement(product, placement, 1)
    const back = placement.view === 'back'
    const surface = model.getObjectByName(back ? 'Cloth_mesh_3' : 'Cloth_mesh_24')
    assert.ok(surface, `${name} surface exists`)
    const point = toShirtPosition(value, placement.view, region)
    raycaster.set(new THREE.Vector3(point.x, point.y, back ? -2 : 2), new THREE.Vector3(0, 0, back ? 1 : -1))
    const hit = raycaster.intersectObject(surface)[0]
    assert.ok(hit, `${name} intersects the shirt`)
    const width = value.size * region.width / SHIRT_REGION_WIDTH_CM
    const decal = new DecalGeometry(surface, hit.point, new THREE.Euler(0, back ? Math.PI : 0, 0), new THREE.Vector3(width, width, 0.08))
    assert.ok(decal.getAttribute('position').count > 0, `${name} produces a visible decal`)
    decal.dispose()
  }
})

test('cap placement projects onto the curved front for different logo shapes and positions', async () => {
  const bytes = await readFile(new URL('../../public/models/sandbox/baseball_cap.glb', import.meta.url))
  const jsonLength = bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString())
  for (const material of json.materials) {
    delete material.normalTexture
    delete material.extensions
  }
  delete json.extensionsUsed
  const jsonBytes = Buffer.from(JSON.stringify(json))
  const paddedLength = (jsonBytes.length + 3) & ~3
  const binaryChunk = bytes.subarray(20 + jsonLength)
  const glb = Buffer.alloc(20 + paddedLength + binaryChunk.length, 0x20)
  glb.writeUInt32LE(0x46546c67, 0)
  glb.writeUInt32LE(2, 4)
  glb.writeUInt32LE(glb.length, 8)
  glb.writeUInt32LE(paddedLength, 12)
  glb.writeUInt32LE(0x4e4f534a, 16)
  jsonBytes.copy(glb, 20)
  binaryChunk.copy(glb, 20 + paddedLength)
  const buffer = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength)
  const model = (await new GLTFLoader().parseAsync(buffer, '')).scene
  let box = new THREE.Box3().setFromObject(model)
  const size = box.getSize(new THREE.Vector3())
  model.scale.setScalar(0.7 / Math.max(size.x, size.y, size.z))
  model.updateMatrixWorld(true)
  box = new THREE.Box3().setFromObject(model)
  model.position.sub(box.getCenter(new THREE.Vector3()))
  model.updateMatrixWorld(true)
  box = new THREE.Box3().setFromObject(model)
  const region = getCapRegion(box)
  const surface = model.getObjectByName('mainCap').children.find((child) => child.isMesh)
  assert.ok(surface)
  const product = sandboxProducts.cap
  const placement = product.placements.frontCenter
  const raycaster = new THREE.Raycaster()

  for (const ratio of [0.5, 1, 3]) {
    for (const requested of [placement, { x: 0, y: 0, size: 2 }, { x: 400, y: 400, size: 2 }]) {
      const value = clampPlacement(product, placement, requested, ratio)
      const point = toShirtPosition(value, 'front', region)
      raycaster.set(new THREE.Vector3(point.x, point.y, 2), new THREE.Vector3(0, 0, -1))
      const hit = raycaster.intersectObject(surface)[0]
      assert.ok(hit, `cap surface exists at ${value.x}, ${value.y} for ratio ${ratio}`)
      const normal = hit.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(surface.matrixWorld)).normalize()
      const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal))
      const width = value.size * region.width / CAP_REGION_WIDTH_CM
      const decal = new DecalGeometry(surface, hit.point, rotation, new THREE.Vector3(width, width / ratio, 0.2))
      assert.ok(decal.getAttribute('position').count > 0, `cap decal exists for ratio ${ratio}`)
      const uv = decal.getAttribute('uv')
      let minU = 1
      let maxU = 0
      let minV = 1
      let maxV = 0
      for (let index = 0; index < uv.count; index += 1) {
        minU = Math.min(minU, uv.getX(index))
        maxU = Math.max(maxU, uv.getX(index))
        minV = Math.min(minV, uv.getY(index))
        maxV = Math.max(maxV, uv.getY(index))
      }
      assert.ok(minU < 0.05 && maxU > 0.95 && minV < 0.05 && maxV > 0.95,
        `cap decal covers the artwork at ${value.x}, ${value.y} for ratio ${ratio}: ${[minU, maxU, minV, maxV]}`)
      decal.dispose()
    }
  }
})
