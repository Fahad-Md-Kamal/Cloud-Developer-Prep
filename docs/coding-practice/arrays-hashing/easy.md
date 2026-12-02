---
title: "Arrays & Hashing — Easy Practice"
---

# Arrays & Hashing — Easy Practice

A **hash map** (dictionary) or **hash set** turns "have I seen this
value / how many times" checks from an O(n) scan into an O(1) average
lookup — the pattern tying every problem on this page together. Each
entry below is a quick drill: problem, approach, solution, complexity.
Where the deeper pattern intuition already lives on another page, this
page links to it instead of re-explaining it.

## 1. Two Sum

See [Arrays & Hashing §2.1.3](../../dsa/core-patterns/arrays-and-hashing.md#213-two-sum)
for the full walkthrough — this is the condensed drill version.

**Problem:** Given an array of integers `nums` and an integer `target`,
return the indices of the two numbers that add up to `target`. Exactly
one valid pair exists; the same element can't be reused.

**Example:**

```text
Input: nums = [2,7,11,15], target = 9
Output: [0,1]          # nums[0] + nums[1] == 9
```

**Approach:** One pass with a hash map of `value -> index` — for each
number, check whether `target - number` was already seen before adding
the current number to the map.

**Solution:**

```python
def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i
    return []
```

**Complexity:** Time O(n), Space O(n).

---

## 2. Contains Duplicate

See [Arrays & Hashing §2.1.2](../../dsa/core-patterns/arrays-and-hashing.md#212-contains-duplicate)
for the full walkthrough.

**Problem:** Given an integer array `nums`, return `true` if any value
appears at least twice.

**Example:**

```text
Input: nums = [1,2,3,1]
Output: true
```

**Approach:** A set only keeps unique values — if converting the array
to a set shrinks its length, something repeated.

**Solution:**

```python
def contains_duplicate(nums: list[int]) -> bool:
    return len(set(nums)) != len(nums)
```

**Complexity:** Time O(n), Space O(n).

---

## 3. Majority Element

See [Arrays & Hashing §2.1.1](../../dsa/core-patterns/arrays-and-hashing.md#211-majority-element-grind-75)
for the full Boyer-Moore Voting walkthrough.

**Problem:** Given an array `nums` of size `n`, return the element that
appears more than `floor(n / 2)` times. A majority element is
guaranteed to exist.

**Example:**

```text
Input: nums = [2,2,1,1,1,2,2]
Output: 2
```

**Approach:** Boyer-Moore Voting — track a candidate and a count;
matching the candidate increments it, anything else decrements it, and
a count of zero picks a new candidate. The true majority element always
survives this cancellation.

**Solution:**

```python
def majority_element(nums: list[int]) -> int:
    count = 0
    candidate = None
    for num in nums:
        if count == 0:
            candidate = num
        count += 1 if num == candidate else -1
    return candidate
```

**Complexity:** Time O(n), Space O(1).

---

## 4. Valid Anagram

**Problem:** Given two strings `s` and `t`, return `true` if `t` is an
anagram of `s` — the same characters, same counts, any order.

**Example:**

```text
Input: s = "anagram", t = "nagaram"
Output: true

Input: s = "rat", t = "car"
Output: false
```

**Approach:**

- Different lengths can never be anagrams — check that first and bail
  out early.
- Count every character in `s` into a hash map, then walk `t`
  decrementing counts. If any character in `t` isn't in the map (or its
  count goes negative), they aren't anagrams.
- At the end, every count should have cancelled back to exactly zero —
  the map itself should be empty of nonzero entries.

**Solution:**

```python
def valid_anagram(s: str, t: str) -> bool:
    if len(s) != len(t):
        return False

    counts: dict[str, int] = {}
    for ch in s:
        counts[ch] = counts.get(ch, 0) + 1

    for ch in t:
        if ch not in counts:
            return False
        counts[ch] -= 1
        if counts[ch] == 0:
            del counts[ch]

    return not counts
```

**Complexity:** Time O(n), Space O(1) — at most 26 lowercase letters in
the map regardless of string length (or O(k) for a k-character
alphabet in the general case).

---

## 5. Intersection of Two Arrays

**Problem:** Given two integer arrays, return their intersection —
each shared element appears in the result only once, in any order.

**Example:**

```text
Input: nums1 = [1,2,2,1], nums2 = [2,2]
Output: [2]
```

**Approach:** Convert both arrays to sets and take the set
intersection — Python's `&` operator does exactly this in one step,
reusing the same "set membership is O(1)" idea as every other problem
on this page instead of nested loops comparing every pair.

**Solution:**

```python
def intersection(nums1: list[int], nums2: list[int]) -> list[int]:
    return list(set(nums1) & set(nums2))
```

**Complexity:** Time O(n + m), Space O(n + m).

## Code Samples

No dedicated code samples for this page — the solutions above are
complete, runnable Python functions.
