# Daevor AI • Connected cities

Use a current Node.js LTS release. From the extracted folder run

    npm ci
    npm run dev

Open the URL printed by Vite. A WebGL 2 browser with hardware acceleration is recommended. All models, Draco decoder files and fonts are local. Serve the site over HTTP. Opening index.html directly from disk will not work.

## Production

A prebuilt dist folder is included. To preview it without installing Node dependencies, run the following in the project folder and visit http://localhost:8080

    python -m http.server 8080 --directory dist

On Windows, preview.bat starts this server using the Python launcher. To rebuild after edits run npm run build. Deploy the contents of dist together.

## Travel

Choose a page from the header to ride there. Drag to orbit, use the skip button to arrive immediately, or select Explore the city to browse the map. The sky to underwater journey transfers at Home.

| Page | Scene | Travel from Home |
| --- | --- | --- |
| Home | Main city | Transport hub |
| About us | Sky city | Drone taxi |
| What we offer | Future city | Speedboat |
| Our expertise | Tall buildings | Aurelia X-7 hover car |
| Contact us | Underwater city | Nereid submarine |

The Abyss AUV patrols the open underwater city. The four station types come from the supplied Vehicles.glb mesh. Parked vehicles are visual copies at each stop. When a trip starts, the two affected parking spaces are reserved for the active vehicle and repopulated after arrival.

## Blender scene matching

All six source scenes were inspected using Blender 5.3. The browser uses the GLB meshes and the additional texture maps extracted from the packed Blender files in public/blender. Original editable Blender sources remain separate.

- Main City has water at Z = 0 and asphalt at Z = 1.26. At 0.46 scale the road sits 0.58 units above sea level. Water uses the supplied color, green-channel roughness and normal textures, with normal strength 0.25 and 14 source units per repeat. Rotated texture samples reduce repeating patterns and the sky provides reflections.
- Tall Buildings and Future City have no separate ocean plane. Their grass and island deck were placed 0.065 and 0.34 units above water respectively, leaving their lower surfaces below the waterline. Sky City uses scale 0.54 instead of 0.37. The underwater city sits on the seabed 60 units down.
- Underwater.json maps the original window, palette and fish emission images to Blender strengths. The extra wireframe shell, ring and gate have been removed. Small glass roofs belonging to the supplied architecture remain.
- src/scene/blender.js contains the texture loading and four-way station split. src/scene/main.js contains berth locations and lighting. The render is a real-time Three.js interpretation, with different shading and color management from Blender.


## Editing

- src/scene/world.js loads the GLBs and configures scaling, distance detail, fleet orientation and animation.
- src/scene/main.js controls camera framing, island locations, vehicle paths, the intro and interactions.
- public/world contains the original six GLB exports. public/far contains simplified city meshes for distant views. Replace both versions when updating a city. The original finite water plane is replaced with a world-sized surface using the Main City material maps.
- src/pages.js contains the original text placeholders. Complete the company copy and contact details before publishing.
- tests/world.py checks all 20 directed page changes using Python Playwright and Chromium against a running Vite server. It advances simulated time between endpoints. It does not measure FPS or check every frame for clipping.

## Fountain approach and transport stops

Our expertise uses the Tall Buildings GLB. The original Blender and GLB files are unchanged. The scene rotation and layout are in src/scene/harbour.js. The bridge is assembled from triangles clipped from the straight elevated road in Tall buildings.blend, between Blender Y 326 and 352. The saved front-road.json includes positions and UVs for the solid palette and glass. The scene repeats and grades this mesh to meet Main City and the fountain junction. The rover follows the same elevation function.

The helipad sits on the lawn in front of the violet towers at Blender (-136, 360), on the left of the view, clear of the nearest building by about 35 Blender units. The marine stops sit against the straight shoreline at X = -320. Vehicle and station dimensions are scaled together in src/scene/main.js. All other islands keep their existing layout with smaller stations and adjusted approach lengths.

Run node tests/harbour.mjs with a current Node LTS version to test the approach direction, deck height, shoreline overlap and junction.

To regenerate the road data after editing the source, run the following from the project root with Blender 5.3 available on PATH. The model must retain the original coordinate frame and mesh names.

    blender -b "/path/to/Tall buildings.blend" --python tools/extract_front_road.py
    npm run build

## Our Expertise • city view

The standard arrival view uses a lower lens angle of about 8° and centres on the façades. Choose Look around the city to orbit or zoom. The animated fountain, lawn shading, tree instancing, route through the island and local drone flights are in src/scene/expertise.js. These changes are applied to the Tall Buildings scene at runtime, leaving the original GLBs intact.

The car now follows the elevated curves past the fountain. Its solar canopy is located at Blender coordinates (-55, 354) on a short elevated turnout. Both blue patrol drones were separated from the merged meshes using the source coordinates. The patrols and water jets use elapsed scene time. The drone taxi serving About us remains a separate vehicle. If you re-export the island with new transforms or a different mesh layout, recheck the extraction regions and the road samples.

### Our Expertise sunset

The 4096 × 2048 panorama in public/blender/tall-sunset.jpg is a Cycles render of the World in Tall buildings.blend. The Expertise view uses it for both the background and ocean reflections. The rear planting uses 245 [x, y, height] entries in src/scene/rear-grove.json in Blender coordinates. The trees share the island's existing geometry and materials. The lawn shader uses a 0.93 linear colour multiplier.
