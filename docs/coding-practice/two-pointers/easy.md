---
title: "Two Pointers — Easy Practice"
---

# Two Pointers — Easy Practice

**Two pointers** walk through a sequence with two indices instead of
one — from opposite ends closing inward, or one chasing the other at
a different speed — to avoid the nested loop a brute-force scan would
otherwise need. Each entry below is a quick drill: problem, approach,
solution, complexity.

## 1. Valid Palindrome

See [Two Pointers §2.2.1](../../dsa/core-patterns/two-pointers.md#221-valid-palindrome)
for the full walkthrough.

**Problem:** Given a string, determine if it's a palindrome, considering
only alphanumeric characters and ignoring case.

**Example:**

```text
Input: s = "A man, a plan, a canal: Panama"
Output: true
```

**Approach:** One pointer from the start, one from the end, closing
toward the middle — skip non-alphanumeric characters as they're
encountered, compare the rest case-insensitively, and stop at the first
mismatch (or when the pointers meet).

**Solution:**

```python
def is_valid_palindrome(s: str) -> bool:
    filtered = [c.lower() for c in s if c.isalnum()]
    l, r = 0, len(filtered) - 1
    while l < r:
        if filtered[l] != filtered[r]:
            return False
        l += 1
        r -= 1
    return True
```

**Complexity:** Time O(n), Space O(n) for the filtered copy (O(1) extra
if filtering in place with index arithmetic instead).

---

## 2. Reverse String

**Problem:** Reverse a list of characters in place — O(1) extra space,
not a new array.

**Example:**

```text
Input: s = ["h","e","l","l","o"]
Output: ["o","l","l","e","h"]
```

**Approach:** The textbook two-pointer swap — one pointer at each end,
swap, step both inward, stop when they cross. No extra array needed
because swapping is symmetric: once two positions are swapped, neither
needs to be revisited.

**Solution:**

```python
def reverse_string(s: list[str]) -> None:
    l, r = 0, len(s) - 1
    while l < r:
        s[l], s[r] = s[r], s[l]
        l += 1
        r -= 1
```

**Complexity:** Time O(n), Space O(1).

---

## 3. Squares of a Sorted Array

**Problem:** Given an integer array sorted in non-decreasing order
(which may include negatives), return an array of the squares of each
number, also sorted in non-decreasing order.

**Example:**

```text
Input: nums = [-4,-1,0,3,10]
Output: [0,1,9,16,100]
```

**Approach:**

- Squaring a sorted-but-possibly-negative array doesn't keep it
  sorted — the most negative number can square to the largest value.
  Re-sorting the squared array costs O(n log n); two pointers get it
  done in O(n) instead.
- The **largest** square always comes from whichever end (leftmost
  negative or rightmost positive) has the greater absolute value — so
  compare `abs(nums[l])` vs `abs(nums[r])` and place the bigger square
  at the back of the result, working inward and filling the output
  array from the end toward the front.

**Solution:**

```python
def sorted_squares(nums: list[int]) -> list[int]:
    n = len(nums)
    result = [0] * n
    l, r = 0, n - 1
    for i in range(n - 1, -1, -1):
        if abs(nums[l]) > abs(nums[r]):
            result[i] = nums[l] * nums[l]
            l += 1
        else:
            result[i] = nums[r] * nums[r]
            r -= 1
    return result
```

**Complexity:** Time O(n), Space O(n) for the output (required by the
problem; O(1) extra beyond it).

---

## 4. Merge Strings Alternately

See [Two Pointers §2.2.4](../../dsa/core-patterns/two-pointers.md#224-merge-strings-alternately)
for the full walkthrough.

**Problem:** Given two strings `word1` and `word2`, merge them by
adding letters in alternating order, starting with `word1`. If one
string is longer, append its remaining letters once the other runs
out.

**Example:**

```text
Input: word1 = "abc", word2 = "pqr"
Output: "apbqcr"
```

**Approach:** Two independent pointers, one per string, each advancing
only while its string still has characters left — so the shorter
string's pointer simply stops contributing once exhausted, and the
longer string's remaining tail gets appended on its own.

**Solution:**

```python
def merge_alternately(word1: str, word2: str) -> str:
    result = []
    i, j = 0, 0
    while i < len(word1) or j < len(word2):
        if i < len(word1):
            result.append(word1[i])
            i += 1
        if j < len(word2):
            result.append(word2[j])
            j += 1
    return "".join(result)
```

**Complexity:** Time O(n + m), Space O(n + m).

---

## 5. Is Subsequence

**Problem:** Given two strings `s` and `t`, return `true` if `s` is a
subsequence of `t` — every character of `s` appears in `t` in the same
relative order, not necessarily contiguous.

**Example:**

```text
Input: s = "abc", t = "ahbgdc"
Output: true

Input: s = "axc", t = "ahbgdc"
Output: false
```

**Approach:** Two pointers moving at different speeds — walk `t` with
one pointer, and advance a second pointer into `s` only when the
current characters match. If the `s` pointer reaches the end of `s`
before `t` runs out, every character of `s` was found in order.

**Solution:**

```python
def is_subsequence(s: str, t: str) -> bool:
    i = 0
    for ch in t:
        if i < len(s) and s[i] == ch:
            i += 1
    return i == len(s)
```

**Complexity:** Time O(n) where n is `len(t)`, Space O(1).

## Code Samples

No dedicated code samples for this page — the solutions above are
complete, runnable Python functions.
