---
title: "Arrays & Hashing — Hard Practice"
---

# Arrays & Hashing — Hard Practice

Arrays & Hashing doesn't have many canonical Hard-tier problems — most
of the genuinely hard array problems lean on a different pattern
(two pointers, dynamic programming, a heap). This page has one solid
entry rather than padding with problems that don't really belong here.

## 1. First Missing Positive

**Problem:** Given an unsorted integer array `nums` (which may contain
negatives, zeros, and duplicates), return the smallest missing positive
integer — in O(n) time and O(1) extra space.

**Example:**

```text
Input: nums = [3,4,-1,1]
Output: 2

Input: nums = [1,2,0]
Output: 3

Input: nums = [7,8,9,11,12]
Output: 1
```

**Approach:**

- The O(1)-space constraint rules out a hash set — the classic
  "put every value in a set, then check 1, 2, 3, ..." approach from the
  rest of this chapter needs O(n) extra space, so this problem forces a
  different trick.
- The key insight: the answer is always between `1` and `n + 1`
  (an array of length `n` can contain at most `n` distinct positive
  values before 1..n is fully "used up"). That bounds the search space
  to indices the array itself already has room for.
- Use the array **as its own hash set**: for each value `v` in range
  `[1, n]`, place it at index `v - 1` by swapping, as if the array were
  a bucket array indexed by value. Out-of-range values (negatives,
  zero, anything bigger than `n`) are simply left wherever they land —
  they can never be the answer anyway.
- After placing everything possible, scan the array: the first index
  `i` where `nums[i] != i + 1` means `i + 1` is missing. If every index
  matches, the answer is `n + 1` (every value `1..n` was present).

**Solution:**

```python
def first_missing_positive(nums: list[int]) -> int:
    n = len(nums)

    for i in range(n):
        while 1 <= nums[i] <= n and nums[nums[i] - 1] != nums[i]:
            correct = nums[i] - 1
            nums[i], nums[correct] = nums[correct], nums[i]

    for i in range(n):
        if nums[i] != i + 1:
            return i + 1

    return n + 1
```

**Complexity:** Time O(n) — each swap places at least one value into
its correct final position, so the inner `while` loop runs at most n
times in total across the whole outer loop, not n times per iteration.
Space O(1) — the input array itself is reused as the hash set.

## Code Samples

No dedicated code samples for this page — the solution above is a
complete, runnable Python function.
