---
title: "Arrays & Hashing — Medium Practice"
---

# Arrays & Hashing — Medium Practice

The same hash map/set toolkit from
[Easy Practice](easy.md), applied where a single hash lookup isn't
quite enough on its own — grouping by a derived key, counting plus a
bucket sort, or a prefix/suffix product built without division.

## 1. Group Anagrams

See [Arrays & Hashing §2.1.3](../../dsa/core-patterns/arrays-and-hashing.md#213-group-anagrams)
for the full walkthrough.

**Problem:** Given an array of strings, group the anagrams together.
Any order for the groups, and for the strings within a group, is fine.

**Example:**

```text
Input: strs = ["eat","tea","tan","ate","nat","bat"]
Output: [["bat"],["nat","tan"],["ate","eat","tea"]]
```

**Approach:** Two strings are anagrams exactly when their sorted
characters match — so the sorted string makes a perfect hash map key:
group every original string under the key its sorted version produces.

**Solution:**

```python
def group_anagrams(strs: list[str]) -> list[list[str]]:
    groups: dict[str, list[str]] = {}
    for s in strs:
        key = "".join(sorted(s))
        groups.setdefault(key, []).append(s)
    return list(groups.values())
```

**Complexity:** Time O(n · k log k) for n strings of max length k
(sorting each one), Space O(n · k).

---

## 2. Top K Frequent Elements

See [Arrays & Hashing §2.1.4](../../dsa/core-patterns/arrays-and-hashing.md#214-top-k-frequent-elements)
for the full walkthrough.

**Problem:** Given an integer array and an integer `k`, return the `k`
most frequent elements.

**Example:**

```text
Input: nums = [1,1,1,2,2,3], k = 2
Output: [1,2]
```

**Approach:** Counting frequencies is a single hash map pass. Sorting
by frequency would cost O(n log n); **bucket sort** avoids that —
index `i` of a bucket array holds every number that appears exactly
`i` times (a frequency can never exceed the array's length), so reading
buckets from the highest index down yields the most frequent elements
first, in O(n) total.

**Solution:**

```python
def top_k_frequent(nums: list[int], k: int) -> list[int]:
    counts: dict[int, int] = {}
    for n in nums:
        counts[n] = counts.get(n, 0) + 1

    buckets: list[list[int]] = [[] for _ in range(len(nums) + 1)]
    for num, freq in counts.items():
        buckets[freq].append(num)

    result = []
    for freq in range(len(buckets) - 1, 0, -1):
        for num in buckets[freq]:
            result.append(num)
            if len(result) == k:
                return result
    return result
```

**Complexity:** Time O(n), Space O(n).

---

## 3. Product of Array Except Self

See [Arrays & Hashing §2.1.5](../../dsa/core-patterns/arrays-and-hashing.md#215-product-of-array-except-self)
for the full walkthrough.

**Problem:** Given an integer array `nums`, return an array where
`result[i]` is the product of every element except `nums[i]` —
without using division, and in O(n) time.

**Example:**

```text
Input: nums = [1,2,3,4]
Output: [24,12,8,6]
```

**Approach:** `result[i]` is "product of everything to the left of i"
times "product of everything to the right of i." Compute the left
products in one left-to-right pass, then fold in the right products in
one right-to-left pass over the same array — no division needed, and
no extra array beyond the output.

**Solution:**

```python
def product_except_self(nums: list[int]) -> list[int]:
    n = len(nums)
    result = [1] * n

    prefix = 1
    for i in range(n):
        result[i] = prefix
        prefix *= nums[i]

    suffix = 1
    for i in range(n - 1, -1, -1):
        result[i] *= suffix
        suffix *= nums[i]

    return result
```

**Complexity:** Time O(n), Space O(1) excluding the output array.

---

## 4. Longest Consecutive Sequence

See [Arrays & Hashing §2.1.6](../../dsa/core-patterns/arrays-and-hashing.md#216-longest-consecutive-sequence)
for the full walkthrough.

**Problem:** Given an unsorted integer array, return the length of the
longest run of consecutive integers — in O(n) time (sorting first would
be O(n log n), too slow for the intended solution).

**Example:**

```text
Input: nums = [100,4,200,1,3,2]
Output: 4          # the run 1,2,3,4
```

**Approach:** Put every number in a set for O(1) lookups. Only start
counting a run from a number that is the **start** of one — i.e.
`n - 1` is not in the set — so each run gets counted exactly once from
its beginning, instead of once per element.

**Solution:**

```python
def longest_consecutive(nums: list[int]) -> int:
    num_set = set(nums)
    longest = 0
    for n in num_set:
        if n - 1 not in num_set:
            length = 1
            while n + length in num_set:
                length += 1
            longest = max(longest, length)
    return longest
```

**Complexity:** Time O(n), Space O(n).

---

## 5. Valid Sudoku

**Problem:** Given a 9x9 Sudoku board (partially filled, `.` for
empty), determine if the filled cells satisfy Sudoku's rules: no digit
repeats in any row, column, or 3x3 sub-box. Only the filled cells need
to be validated — the board doesn't need to be solvable.

**Approach:**

- Track what's been seen per row, per column, and per 3x3 box, each as
  its own set — 9 of each, 27 sets total.
- A cell's box index comes from its row/column:
  `(row // 3) * 3 + col // 3` maps any of the 81 cells to one of the 9
  boxes.
- Scan once; if a digit is already in that row's, column's, or box's
  set, the board is invalid.

**Solution:**

```python
def is_valid_sudoku(board: list[list[str]]) -> bool:
    rows = [set() for _ in range(9)]
    cols = [set() for _ in range(9)]
    boxes = [set() for _ in range(9)]

    for r in range(9):
        for c in range(9):
            val = board[r][c]
            if val == ".":
                continue
            b = (r // 3) * 3 + c // 3
            if val in rows[r] or val in cols[c] or val in boxes[b]:
                return False
            rows[r].add(val)
            cols[c].add(val)
            boxes[b].add(val)

    return True
```

**Complexity:** Time O(1) (always 81 cells), Space O(1) (always 27
fixed-size sets) — or O(n²) / O(n²) if generalized to an n x n board.

---

## 6. Encode and Decode Strings

**Problem:** Design an algorithm to encode a list of strings into one
string, and decode that string back into the original list. The
strings may contain any character, including delimiters you might
otherwise think to split on.

**Approach:**

- A naive delimiter (like a comma) breaks the moment a string in the
  list contains that delimiter itself — the encoding has to be
  self-describing instead of relying on a character that's assumed
  never to appear in the data.
- Prefix each string with its own length and a separator the length
  itself can't be confused with: `"<length>#<string>"`. Since the
  decoder reads the length first, it knows exactly how many characters
  to consume next, no matter what they are.
- Decoding reads the digits up to the next `#`, converts them to an
  integer, then slices exactly that many characters as the next string.

**Solution:**

```python
def encode(strs: list[str]) -> str:
    return "".join(f"{len(s)}#{s}" for s in strs)


def decode(s: str) -> list[str]:
    result = []
    i = 0
    while i < len(s):
        j = i
        while s[j] != "#":
            j += 1
        length = int(s[i:j])
        start = j + 1
        result.append(s[start:start + length])
        i = start + length
    return result
```

**Complexity:** Time O(n) for both, Space O(n), where n is the total
character count across all strings.

---

## 7. Subarray Sum Equals K

**Problem:** Given an integer array `nums` and an integer `k`, return
the number of contiguous subarrays whose elements sum to `k`. The array
can contain negative numbers, which rules out a sliding window (a
window's sum isn't guaranteed to grow monotonically as it expands).

**Example:**

```text
Input: nums = [1,1,1], k = 2
Output: 2          # [1,1] (indices 0-1) and [1,1] (indices 1-2)
```

**Approach:**

- Let `prefix[i]` be the sum of `nums[0..i]`. A subarray from `j+1` to
  `i` sums to `k` exactly when `prefix[i] - prefix[j] == k` — i.e.
  `prefix[j] == prefix[i] - k`.
- Track how many times each prefix sum has occurred so far in a hash
  map, while scanning left to right computing a running sum. At each
  step, add however many times `running_sum - k` has already been seen
  — each of those earlier points marks a subarray ending here that sums
  to `k`.
- Seed the map with `{0: 1}` to correctly count subarrays that start at
  index 0 (a "prefix sum of 0 before the array starts").

**Solution:**

```python
def subarray_sum(nums: list[int], k: int) -> int:
    counts = {0: 1}
    total = 0
    result = 0
    for n in nums:
        total += n
        result += counts.get(total - k, 0)
        counts[total] = counts.get(total, 0) + 1
    return result
```

**Complexity:** Time O(n), Space O(n).

## Code Samples

No dedicated code samples for this page — the solutions above are
complete, runnable Python functions.
