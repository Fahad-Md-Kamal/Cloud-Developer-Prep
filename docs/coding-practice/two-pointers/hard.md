---
title: "Two Pointers — Hard Practice"
---

# Two Pointers — Hard Practice

Like [Arrays & Hashing](../arrays-hashing/hard.md), Two Pointers has
one real Hard-tier classic that belongs here — most of the genuinely
hard problems in this space lean on dynamic programming or a different
structure entirely.

## 1. Trapping Rain Water

**Problem:** Given an array of non-negative integers representing an
elevation map (each value is a bar of width 1), compute how much water
it can trap after raining.

**Example:**

```text
Input: height = [0,1,0,2,1,0,1,3,2,1,2,1]
Output: 6
```

**Approach:**

- The water trapped above any single bar `i` is
  `min(max_height_to_its_left, max_height_to_its_right) - height[i]` —
  water can't rise above the shorter of the two walls bounding it, and
  never goes negative.
- The brute-force version computes that left-max and right-max for
  every index by scanning outward each time — O(n²). Precomputing both
  max arrays up front gets it to O(n) time but costs O(n) extra space.
- The two-pointer version gets O(n) time **and** O(1) space: track a
  running `left_max` and `right_max` while closing two pointers inward.
  At each step, advance whichever side currently has the **smaller**
  max — that side's water level is already fully determined (its own
  running max is guaranteed to be the true bound, since the other
  side's max is at least as large), so its contribution can be added
  immediately without waiting to see the rest of the array.

**Solution:**

```python
def trap(height: list[int]) -> int:
    if not height:
        return 0

    l, r = 0, len(height) - 1
    left_max, right_max = height[l], height[r]
    water = 0

    while l < r:
        if left_max < right_max:
            l += 1
            left_max = max(left_max, height[l])
            water += left_max - height[l]
        else:
            r -= 1
            right_max = max(right_max, height[r])
            water += right_max - height[r]

    return water
```

**Complexity:** Time O(n), Space O(1).

## Code Samples

No dedicated code samples for this page — the solution above is a
complete, runnable Python function.
