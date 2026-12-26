# Afterlight Routes

**How far would you walk for shade?** This interactive route planner compares the shortest walk with the least exposed walk you can take within a detour limit.

![A simulated street grid at 14:00. A green detour around a garden cuts the sunlit distance from 655 metres to 70 metres.](preview.png)

**[Download the demo](https://github.com/Naqash99123/afterlight-routes/archive/refs/heads/main.zip)** · Unzip the folder and open `index.html` in a browser. The map and the search run offline.

## Try the 160 metre detour

Leave the endpoints in place and set the clock to 14:00. Move **Max detour** from zero to 160 m, then to 320 m.

| Extra walking allowed | Route length | Metres in direct sun |
| ---: | ---: | ---: |
| 0 m | 800 m | 655 m |
| 160 m | 960 m | 85 m |
| 320 m | 1,120 m | 70 m |

The first two extra blocks cut the simulated sunlit distance by **570 m**. The next two save only **15 m**. Change the clock to noon, close a crossing or move an endpoint to see when that trade-off changes.

The dashed orange line marks the shortest route. Green marks the route with the least sun and covers shared sections. Click a trade-off to change the distance limit or save the map as an SVG.

## How the search works

1. **Estimate shade.** A fixed seed creates 80 buildings on a fictional grid of 117 crossings. At each of 16 evenly spaced sample points along an 80 m street, a ray tests whether a building blocks the sun. Each exposed sample adds 5 m to the edge cost.
2. **Find the minimum distance.** A breadth-first search from B counts how many blocks each open crossing needs to reach the goal. The maximum walk is the minimum distance from A plus the selected detour.
3. **Keep more than one arrival per crossing.** A shady path to a junction may already have used too many blocks. Dynamic programming keeps the lowest exposure for each pair of crossing and step count. An arrival is discarded if even the shortest remaining path would exceed the budget.
4. **Compare the options.** Among equally short walks the planner takes the one with less sun. It adds a longer route to the list only when it improves exposure. Ties in exposure go to the shorter walk.

The grid uses a simplified sun arc and a fixed time for the entire walk. Only buildings cast shadows. Gardens have no canopy in the model. This is an algorithm experiment with fictional geometry. It cannot predict actual heat exposure or guide a real walk.

## Check the planner

Run the tests from this folder with Node.js 18+.

```sh
node test.js
```

The suite checks route costs, disconnected streets and budgets across 19 time settings. It also compares the planner with exhaustive enumeration on 100 seeded 3 × 3 grids at three detour limits each. Exhaustive search checks simple paths because removing a loop never increases distance or sun exposure.

[planner.js](planner.js) contains the geometry and search. [map.js](map.js) draws the SVG. [app.js](app.js) handles interaction and export.
