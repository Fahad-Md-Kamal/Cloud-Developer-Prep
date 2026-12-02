---
title: "Two Pointers — Medium Practice"
---

# Two Pointers — Medium Practice

The same opposite-ends/different-speed pointer toolkit from
[Easy Practice](easy.md), now combined with sorting first (trading
O(n log n) up front to turn an O(n²) or O(n³) search into O(n) or
O(n²)) or a third pointer for in-place partitioning.

## 1. Two Sum II - Input Array Is Sorted

**Problem:** Given a 1-indexed array of integers already sorted in
non-decreasing order, find two numbers that add up to a specific
target. Return their indices (1-indexed), and don't use the same
element twice.

**Example:**

```text
Input: numbers = [2,7,11,15], target = 9
Output: [1,2]          # numbers[0] + numbers[1] == 9
```

**Approach:** Unlike [Two Sum](../arrays-hashing/easy.md#1-two-sum),
the array here is already sorted — that sortedness is exactly what
lets two pointers replace the hash map. Start one pointer at each end:
if the sum is too small, the only way to increase it is moving the
left pointer right (toward larger values); if too large, move the
right pointer left. Each comparison eliminates one pointer position for
good, so the whole array is covered in a single pass.

**Solution:**

```python
def two_sum_sorted(numbers: list[int], target: int) -> list[int]:
    l, r = 0, len(numbers) - 1
    while l < r:
        total = numbers[l] + numbers[r]
        if total == target:
            return [l + 1, r + 1]
        elif total < target:
            l += 1
        else:
            r -= 1
    return []
```

**Complexity:** Time O(n), Space O(1) — better than the hash map
version's O(n) space, precisely because the input is pre-sorted.

---

## 2. 3Sum

See [Two Pointers §2.2.2](../../dsa/core-patterns/two-pointers.md#222-3sum) for
the full walkthrough.

**Problem:** Given an integer array, return all unique triplets that
sum to zero. The solution set must not contain duplicate triplets.

**Example:**

```text
Input: nums = [-1,0,1,2,-1,-4]
Output: [[-1,-1,2],[-1,0,1]]
```

**Approach:** Sort the array first, then fix one number at a time and
solve "find two numbers that sum to `-nums[i]`" with the same
two-pointer technique as problem 1 on the remaining sorted slice —
reducing 3Sum to repeated 2Sum. Skipping a number equal to the previous
one (once sorted) avoids emitting the same triplet twice, and the same
duplicate-skipping has to happen on both inner pointers after a match.

**Solution:**

```python
def three_sum(nums: list[int]) -> list[list[int]]:
    nums.sort()
    res = []
    n = len(nums)
    for i in range(n):
        if i > 0 and nums[i] == nums[i - 1]:
            continue
        if nums[i] > 0:
            break  # sorted: nothing from here on can sum to 0 with two positives
        l, r = i + 1, n - 1
        while l < r:
            total = nums[i] + nums[l] + nums[r]
            if total < 0:
                l += 1
            elif total > 0:
                r -= 1
            else:
                res.append([nums[i], nums[l], nums[r]])
                l += 1
                r -= 1
                while l < r and nums[l] == nums[l - 1]:
                    l += 1
                while l < r and nums[r] == nums[r + 1]:
                    r -= 1
    return res
```

**Complexity:** Time O(n²) — O(n log n) to sort, then an O(n)
two-pointer scan inside an O(n) outer loop. Space O(1) extra beyond the
output (or O(log n)/O(n) depending on the sort's implementation).

---

## 3. 3Sum Closest

**Problem:** Given an integer array and an integer `target`, return the
sum of the three integers closest to `target` — exactly one such sum
is guaranteed.

**Example:**

```text
Input: nums = [-1,2,1,-4], target = 1
Output: 2          # -1 + 2 + 1 == 2, closest to target 1
```

**Approach:** The same sort-then-fix-one-number-then-two-pointer
structure as 3Sum — the only difference is there's no exact-zero target
to match, so every triplet sum encountered gets compared against the
running closest, and the pointer move (shrink from the right if the sum
is too big, grow from the left if too small) is the same logic 3Sum
already uses to search the space efficiently.

**Solution:**

```python
def three_sum_closest(nums: list[int], target: int) -> int:
    nums.sort()
    n = len(nums)
    closest = nums[0] + nums[1] + nums[2]
    for i in range(n):
        l, r = i + 1, n - 1
        while l < r:
            total = nums[i] + nums[l] + nums[r]
            if abs(total - target) < abs(closest - target):
                closest = total
            if total < target:
                l += 1
            elif total > target:
                r -= 1
            else:
                return total  # exact match, can't get any closer
    return closest
```

**Complexity:** Time O(n²), Space O(1) extra.

---

## 4. Container With Most Water

See [Two Pointers §2.2.3](../../dsa/core-patterns/two-pointers.md#223-container-with-most-water)
for the full walkthrough.

**Problem:** Given an array of heights representing vertical lines,
find two lines that, together with the x-axis, form a container
holding the most water.

**Example:**

```text
Input: height = [1,8,6,2,5,4,8,3,7]
Output: 49
```

**Approach:** Start with the widest possible container (both pointers
at the ends) and move only the pointer at the **shorter** line inward —
moving the taller one can only lose width without ever gaining height
(the container's height is capped by the shorter line either way), so
it can never improve the area. Moving the shorter one is the only
move that has any chance of finding something better.

**Solution:**

```python
def max_area(height: list[int]) -> int:
    l, r = 0, len(height) - 1
    best = 0
    while l < r:
        best = max(best, (r - l) * min(height[l], height[r]))
        if height[l] < height[r]:
            l += 1
        else:
            r -= 1
    return best
```

**Complexity:** Time O(n), Space O(1).

---

## 5. Sort Colors

**Problem:** Given an array with only the values `0`, `1`, and `2`
(representing red, white, and blue), sort it in place in one pass,
without using a library sort function.

**Example:**

```text
Input: nums = [2,0,2,1,1,0]
Output: [0,0,1,1,2,2]
```

**Approach:** The **Dutch National Flag** algorithm — three pointers
instead of two: `low` and `high` mark the boundaries of the region
still being sorted, `mid` scans through it.

- `nums[mid] == 0` → swap it to the `low` boundary, advance both
  `low` and `mid` (the swapped-in value at `mid` is already known to be
  `1` or already processed, safe to move past).
- `nums[mid] == 1` → it's already in the right zone; just advance
  `mid`.
- `nums[mid] == 2` → swap it to the `high` boundary and shrink `high`
  — but **don't** advance `mid`, because the value just swapped in
  from the high end hasn't been examined yet.

**Solution:**

```python
def sort_colors(nums: list[int]) -> None:
    low, mid, high = 0, 0, len(nums) - 1
    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1
```

**Complexity:** Time O(n) — one pass, Space O(1).

---

## 6. Remove Duplicates from Sorted Array II

**Problem:** Given an integer array sorted in non-decreasing order,
remove duplicates in place so each unique value appears at most
**twice**, preserving relative order. Return the new length; the first
that many elements of the array should hold the result.

**Example:**

```text
Input: nums = [1,1,1,2,2,3]
Output: 5, nums = [1,1,2,2,3,...]
```

**Approach:** A **slow/fast** pointer pair, not opposite-ends — `slow`
marks where the next valid element should be written, `fast` scans
ahead. The key test: compare the candidate value `nums[fast]` against
`nums[slow - 2]` (two positions back in the *already-written* result,
not two positions back in the original array) — if they differ, this
value hasn't appeared twice yet in the result, so it's safe to keep.

**Solution:**

```python
def remove_duplicates_ii(nums: list[int]) -> int:
    if len(nums) <= 2:
        return len(nums)

    slow = 2
    for fast in range(2, len(nums)):
        if nums[fast] != nums[slow - 2]:
            nums[slow] = nums[fast]
            slow += 1
    return slow
```

**Complexity:** Time O(n), Space O(1).

## Code Samples

No dedicated code samples for this page — the solutions above are
complete, runnable Python functions.
