// Stores distinct points in a uniform grid, so that the points in a region can be found without checking all of them.
class PointGrid {
	private static readonly CELL_SIZE = 0.25;
	// Allows cell indices from -65536 to 65535 on each axis
	private static readonly KEY_RANGE = 131072;

	private readonly cells: Map<number, Vector3[]> = new Map();

	private static getCellIndex(coordinate: number): number {
		return Math.floor(coordinate / PointGrid.CELL_SIZE);
	}

	private static getKey(x: number, y: number, z: number): number {
		let offset = PointGrid.KEY_RANGE / 2;
		return ((x + offset) * PointGrid.KEY_RANGE + y + offset) * PointGrid.KEY_RANGE + z + offset;
	}

	// Adds a point, unless the grid already contains it
	public add(point: Vector3) {
		let key = PointGrid.getKey(PointGrid.getCellIndex(point.x), PointGrid.getCellIndex(point.y), PointGrid.getCellIndex(point.z));
		let cell = this.cells.get(key);
		if (cell === undefined) {
			this.cells.set(key, [point]);
		} else if (!containsPoint(cell, point)) {
			cell.push(point);
		}
	}

	// Returns all points in the bounding box of the triangle, extended by a margin on each side
	public getPointsNearTriangle(triangle: Triangle, margin: number): Vector3[] {
		let minX = Math.min(triangle.v1.x, triangle.v2.x, triangle.v3.x) - margin;
		let minY = Math.min(triangle.v1.y, triangle.v2.y, triangle.v3.y) - margin;
		let minZ = Math.min(triangle.v1.z, triangle.v2.z, triangle.v3.z) - margin;
		let maxX = Math.max(triangle.v1.x, triangle.v2.x, triangle.v3.x) + margin;
		let maxY = Math.max(triangle.v1.y, triangle.v2.y, triangle.v3.y) + margin;
		let maxZ = Math.max(triangle.v1.z, triangle.v2.z, triangle.v3.z) + margin;

		let result: Vector3[] = [];
		for (let x = PointGrid.getCellIndex(minX); x <= PointGrid.getCellIndex(maxX); x++) {
			for (let y = PointGrid.getCellIndex(minY); y <= PointGrid.getCellIndex(maxY); y++) {
				for (let z = PointGrid.getCellIndex(minZ); z <= PointGrid.getCellIndex(maxZ); z++) {
					for (let point of this.cells.get(PointGrid.getKey(x, y, z)) ?? []) {
						if (point.x >= minX && point.x <= maxX
							&& point.y >= minY && point.y <= maxY
							&& point.z >= minZ && point.z <= maxZ) {
							result.push(point);
						}
					}
				}
			}
		}
		return result;
	}
}
