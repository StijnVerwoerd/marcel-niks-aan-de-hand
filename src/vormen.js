import * as T from 'three'

export const { PI, sin, cos, abs, atan2, hypot, max, min } = Math
export const { clamp, lerp, damp, smoothstep } = T.MathUtils
export const dark = 0x24232b
export const honey = 0xffb820
export const ice = 0xfff3cf
export const flame = 0xed5327

const cube = new T.BoxGeometry()
const ball = new T.DodecahedronGeometry(.5)
const tube = new T.CylinderGeometry(.5,.5,1,12)
const cone = new T.ConeGeometry(.52,1,7)
const rock = new T.IcosahedronGeometry(.57)
const paint = new T.MeshLambertMaterial({vertexColors:true, flatShading:true})
const tint = new T.Color()
const matrix = new T.Matrix4()
const pos = new T.Vector3()
const axis = new T.Vector3()
const rot = new T.Quaternion()
const angles = new T.Euler()
const point = new T.Vector3()

export function group(parent, x=0, y=0, z=0) {
  const obj = new T.Group()
  obj.position.set(x,y,z)
  parent?.add(obj)
  return obj
}

// Bake the little parts of each rigid body into one coloured mesh.
export class Parts {
  constructor() {
    this.vertices = []
    this.colors = []
  }
  part(geometry, color, x,y,z, w,h,d, rx=0,ry=0,rz=0) {
    matrix.compose(pos.set(x,y,z),rot.setFromEuler(angles.set(rx,ry,rz)),axis.set(w,h,d))
    const {index,attributes} = geometry
    tint.set(color)
    const count = index?.count ?? attributes.position.count
    for (let i=0; i<count; i++) {
      point.fromBufferAttribute(attributes.position,index ? index.getX(i) : i).applyMatrix4(matrix)
      this.vertices.push(point.x,point.y,point.z)
      this.colors.push(tint.r,tint.g,tint.b)
    }
    return this
  }
  box(...p) {return this.part(cube,...p)}
  round(...p) {return this.part(ball,...p)}
  barrel(...p) {return this.part(tube,...p)}
  tip(...p) {return this.part(cone,...p)}
  rock(...p) {return this.part(rock,...p)}
  geometry() {
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    mesh.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    mesh.computeVertexNormals()
    return mesh
  }
  add(parent, x=0,y=0,z=0) {
    const mesh = new T.Mesh(this.geometry(),paint)
    mesh.position.set(x,y,z)
    parent?.add(mesh)
    return mesh
  }
}

export function seed(value) {
  return () => {
    value = Math.imul(value,1664525) + 1013904223 >>> 0
    return value / 4294967296
  }
}

export function instances(parent, geo, points, material=paint) {
  if (!points.length) return
  const mesh = new T.InstancedMesh(geo,material,points.length)
  points.forEach(([x,y,z,w=1,h=w,d=w,yaw=0,shade],i) => {
    matrix.compose(pos.set(x,y,z),rot.setFromEuler(angles.set(0,yaw,0)),axis.set(w,h,d))
    mesh.setMatrixAt(i,matrix)
    if (shade != null) mesh.setColorAt(i,tint.set(shade))
  })
  parent.add(mesh)
  return mesh
}

export function shadow(parent,w,d,opacity=.34) {
  const shade = new T.Mesh(new T.CircleGeometry(1,18),
    new T.MeshBasicMaterial({color:0x301d30,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
  shade.rotation.x = -PI/2
  shade.scale.set(w,d,1)
  parent.add(shade)
  return shade
}

export function release(root) {
  const disposed = new Set()
  root.traverse(o => {
    if (o.isInstancedMesh) o.dispose()
    for (const resource of [o.geometry,o.material?.map,o.material]) {
      if (resource && resource !== paint && !disposed.has(resource)) {
        resource.dispose()
        disposed.add(resource)
      }
    }
  })
  root.clear()
}
