import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization, KHRMaterialsUnlit } from '@gltf-transform/extensions'
import { simplify, meshopt, dequantize, textureCompress } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const source = process.argv[2] || '../marcel3d-cartoon/public/marcel3d-cartoon-web.glb'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization, KHRMaterialsUnlit])
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(source)
// A game-resolution version of all three expressions. Keep the ink contours separate.
await doc.transform(
  dequantize(),
  simplify({ simplifier: MeshoptSimplifier, ratio: .075, error: .006 }),
  textureCompress({ encoder: sharp, resize: [768,768], targetFormat: 'jpeg', quality: 91 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16 })
)
await io.write('docs/marcel.glb', doc)
