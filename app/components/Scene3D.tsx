'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

interface Scene3DProps {
  dimensions: {
    length: number
    width: number
    height: number
    isLShaped: boolean
    length2?: number
    width2?: number
  }
  subwoofers: Array<{
    id: number
    x: number
    y: number
    z: number
  }>
}

export default function Scene3D({ dimensions, subwoofers }: Scene3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    // Scene setup
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0f0f1e)
    sceneRef.current = scene

    // Camera
    const camera = new THREE.PerspectiveCamera(
      60,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    )
    camera.position.set(
      dimensions.length * 1.5,
      dimensions.height * 2,
      dimensions.width * 1.5
    )
    cameraRef.current = camera

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    containerRef.current.appendChild(renderer.domElement)
    rendererRef.current = renderer

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controlsRef.current = controls

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
    scene.add(ambientLight)

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
    directionalLight.position.set(10, 20, 10)
    scene.add(directionalLight)

    // Grid helper
    const gridHelper = new THREE.GridHelper(
      Math.max(dimensions.length, dimensions.width) * 1.5,
      20,
      0x2a2a3e,
      0x1a1a2e
    )
    scene.add(gridHelper)

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate)
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // Handle resize
    const handleResize = () => {
      if (!containerRef.current || !camera || !renderer) return

      const width = containerRef.current.clientWidth
      const height = containerRef.current.clientHeight

      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }

    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      renderer.dispose()
      containerRef.current?.removeChild(renderer.domElement)
    }
  }, [])

  // Update room geometry
  useEffect(() => {
    if (!sceneRef.current) return

    const scene = sceneRef.current

    // Remove old room objects
    const oldRoom = scene.getObjectByName('room')
    if (oldRoom) scene.remove(oldRoom)

    // Create room group
    const roomGroup = new THREE.Group()
    roomGroup.name = 'room'

    // Main room box
    const createRoomBox = (length: number, width: number, height: number, offsetX = 0, offsetZ = 0) => {
      const edges = new THREE.EdgesGeometry(
        new THREE.BoxGeometry(length, height, width)
      )
      const lineMaterial = new THREE.LineBasicMaterial({ color: 0x4a9eff, linewidth: 2 })
      const wireframe = new THREE.LineSegments(edges, lineMaterial)
      wireframe.position.set(length / 2 + offsetX, height / 2, width / 2 + offsetZ)

      // Semi-transparent walls
      const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0x4a9eff,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide
      })

      const walls = new THREE.Mesh(
        new THREE.BoxGeometry(length, height, width),
        wallMaterial
      )
      walls.position.copy(wireframe.position)

      const boxGroup = new THREE.Group()
      boxGroup.add(wireframe)
      boxGroup.add(walls)

      return boxGroup
    }

    const mainBox = createRoomBox(dimensions.length, dimensions.width, dimensions.height)
    roomGroup.add(mainBox)

    // L-shaped extension
    if (dimensions.isLShaped && dimensions.length2 && dimensions.width2) {
      const extensionBox = createRoomBox(
        dimensions.length2,
        dimensions.width2,
        dimensions.height,
        dimensions.length,
        0
      )
      roomGroup.add(extensionBox)
    }

    // Floor grid
    const floorGeometry = new THREE.PlaneGeometry(
      dimensions.length,
      dimensions.width,
      10,
      10
    )
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x2a2a3e,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    })
    const floor = new THREE.Mesh(floorGeometry, floorMaterial)
    floor.rotation.x = -Math.PI / 2
    floor.position.set(dimensions.length / 2, 0, dimensions.width / 2)
    roomGroup.add(floor)

    scene.add(roomGroup)

    // Update camera position
    if (cameraRef.current) {
      const maxDim = Math.max(dimensions.length, dimensions.width, dimensions.height)
      cameraRef.current.position.set(
        dimensions.length * 1.2,
        maxDim * 1.5,
        dimensions.width * 1.2
      )
    }
  }, [dimensions])

  // Update subwoofers
  useEffect(() => {
    if (!sceneRef.current) return

    const scene = sceneRef.current

    // Remove old subwoofers
    const oldSubs = scene.getObjectByName('subwoofers')
    if (oldSubs) scene.remove(oldSubs)

    const subGroup = new THREE.Group()
    subGroup.name = 'subwoofers'

    subwoofers.forEach(sub => {
      // Subwoofer box
      const geometry = new THREE.BoxGeometry(0.4, 0.4, 0.4)
      const material = new THREE.MeshStandardMaterial({
        color: 0xff4757,
        metalness: 0.5,
        roughness: 0.5
      })
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.set(sub.x, 0.2, sub.y)

      // Edge highlight
      const edges = new THREE.EdgesGeometry(geometry)
      const lineMaterial = new THREE.LineBasicMaterial({ color: 0xff6b7a })
      const wireframe = new THREE.LineSegments(edges, lineMaterial)
      wireframe.position.copy(mesh.position)

      // Position marker
      const markerGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.8, 16)
      const markerMaterial = new THREE.MeshStandardMaterial({
        color: 0xffff00,
        emissive: 0xffff00,
        emissiveIntensity: 0.5
      })
      const marker = new THREE.Mesh(markerGeometry, markerMaterial)
      marker.position.set(sub.x, 0.4, sub.y)

      subGroup.add(mesh)
      subGroup.add(wireframe)
      subGroup.add(marker)
    })

    scene.add(subGroup)
  }, [subwoofers])

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '350px',
        borderRadius: '4px',
        overflow: 'hidden',
        background: '#0f0f1e'
      }}
    />
  )
}
