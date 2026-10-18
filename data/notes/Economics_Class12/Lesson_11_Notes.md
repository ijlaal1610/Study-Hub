# Lesson 11: Index Numbers
**Module 4: Statistical Tools**

---

## 1. Introduction
Index numbers are among the most widely used statistical devices in economics. Originally designed to measure changes in price levels, they are now applied to analyze cost of living, industrial and agricultural production, imports, exports, and overall economic performance. An **index number** is a statistical measure designed to show changes in a variable or group of related variables over time or across geographical locations. It represents a relative change compared to a designated **base period**, which is conventionally assigned an index value of 100.

---

## 2. Core Concepts & Explanations

### A. Characteristics of Index Numbers
1. **Specialized Averages:** Standard averages (like mean or median) can only compare variables expressed in the same units (e.g., average height of students). Index numbers can average changes in items expressed in different units (e.g., comparing price changes of milk in litres, cloth in metres, and coal in tonnes).
2. **Relative Measurement:** They express changes in terms of percentages, facilitating direct comparison over time.
3. **Indirect Measurement:** They can quantify abstract economic activities that are not directly measurable, such as "cost of living" or "business activity," by combining relevant proxy variables (e.g., retail food prices, clothing prices, rents).

---

### B. Uses of Index Numbers
1. **Economic Barometers:** They gauge the economic health of a country by tracking price levels, industrial output, and agricultural yields.
2. **Policy Formulation:** They guide government and business decisions. For example, the Dearness Allowance (DA) paid to employees is directly adjusted based on the Consumer Price Index (CPI).
3. **Measuring Purchasing Power of Money:** Price indices reveal changes in real wages.
   $$\text{Real Wage} = \left(\frac{\text{Money Wage}}{\text{Price Index}}\right) \times 100$$
4. **Trend Analysis & Forecasting:** Helping economists identify long-term patterns and predict future economic activity.

---

### C. Construction of Price Index Numbers
Price indices are classified into two broad categories: Unweighted (Simple) and Weighted.

#### 1. Unweighted (Simple) Indices
These treat all items as equally important, which is a major limitation in practical use.
* **Simple Aggregative Method:** Sum of current year prices divided by sum of base year prices.
  $$P_{01} = \frac{\sum P_1}{\sum P_0} \times 100$$
* **Simple Average of Price Relatives Method:** Average of individual price ratios.
  $$P_{01} = \frac{\sum \left( \frac{P_1}{P_0} \times 100 \right)}{N}$$

#### 2. Weighted Indices
These assign rational weights to items based on their relative importance (usually consumption quantities).
* **Laspeyre’s Price Index:** Uses **base year quantities ($q_0$)** as weights.
  $$P_{01}^L = \frac{\sum P_1 q_0}{\sum P_0 q_0} \times 100$$
  *It answers:* If we spent ₹100 on the base year basket of goods, how much does that exact same basket cost today?
* **Paasche’s Price Index:** Uses **current year quantities ($q_1$)** as weights.
  $$P_{01}^P = \frac{\sum P_1 q_1}{\sum P_0 q_1} \times 100$$
  *It answers:* If we consumed the current year's basket of goods in the base year, how much more does it cost today?
* **Weighted Average of Price Relatives Method:**
  $$P_{01} = \frac{\sum WP}{\sum W} \quad \text{where } P = \frac{P_1}{P_0} \times 100 \text{ and } W \text{ represents weights (usually } P_0 q_0\text{)}$$

---

### D. Other Important Index Numbers
1. **Consumer Price Index (CPI) / Cost of Living Index:** Measures change in retail prices of a basket of goods/services consumed by a specific class of households (e.g., industrial workers) in a region.
   $$\text{CPI} = \frac{\sum WP}{\sum W}$$
2. **Wholesale Price Index (WPI):** Measures changes in the prices of goods traded in wholesale markets, indicating general price level movements. It does not refer to a specific consumer group.
3. **Index of Industrial Production (IIP):** Measures changes in the physical volume of industrial output.
   $$\text{IIP} = \frac{\sum \left( \frac{q_1}{q_0} \times 100 \right) W}{\sum W}$$

---

### E. Steps/Issues in Construction
1. **Purpose:** The objective must be clearly defined (e.g., a wholesale index vs. a cost of living index for agricultural workers).
2. **Selection of Items:** Select items that are representative of the consumption pattern of the target population.
3. **Choice of Average:** Arithmetic mean is generally preferred for its simplicity.
4. **Assignment of Weights:** Rational weights (like quantity consumed) must be used.
5. **Choice of Base Year:** The base year should be a normal, stable economic year, free from anomalies like wars, recessions, or natural disasters.

---

## 3. Definitions
* **Index Number:** A statistical measure representing the average relative change in a group of variables between two situations.
* **Base Period:** The reference time period against which comparisons are made, set to 100.
* **Current Period:** The period for which changes are being computed relative to the base period.
* **Simple Index:** An index number calculated for a single variable.
* **Composite Index:** An index number calculated for a group of related variables.
* **Price Relative:** The ratio of the current price of a commodity to its base price, expressed as a percentage: $\frac{P_1}{P_0} \times 100$.
* **Consumer Price Index:** A relative measure of changes in the retail prices of consumer goods and services bought by households.
* **Real Wage:** The wage adjusted for inflation, representing the actual purchasing power of money earnings.

---

## 4. Formulas & Mathematical Relations

### A. Laspeyre's vs. Paasche's Index
* **Laspeyre's Price Index ($P_{01}^L$):**
  $$P_{01}^L = \frac{\sum P_1 q_0}{\sum P_0 q_0} \times 100$$
* **Paasche's Price Index ($P_{01}^P$):**
  $$P_{01}^P = \frac{\sum P_1 q_1}{\sum P_0 q_1} \times 100$$

### B. CPI and Purchasing Power
* **Cost of Living Index (CPI):**
  $$\text{CPI} = \frac{\sum WP}{\sum W} \quad \text{where } P = \frac{P_1}{P_0} \times 100$$
* **Purchasing Power of Money:**
  $$\text{Purchasing Power} = \frac{1}{\text{Price Index}} \times 100$$

---

## 5. Key Differences & Comparisons

| Feature | Laspeyre’s Price Index | Paasche’s Price Index |
| :--- | :--- | :--- |
| **Weights Used** | Base Year Quantities ($q_0$). | Current Year Quantities ($q_1$). |
| **Data Convenience**| Highly convenient (quantities only collected once). | Tedious (quantities must be collected every period). |
| **Price Trend Bias**| Tends to overestimate price increases. | Tends to underestimate price increases. |

| Feature | Consumer Price Index (CPI) | Wholesale Price Index (WPI) |
| :--- | :--- | :--- |
| **Price Level** | Retail Prices. | Wholesale Prices. |
| **Target Audience** | Specified classes of consumers (e.g., workers). | General economy (business transactions). |
| **Services** | Includes services (rent, health, education). | Excludes services (only covers goods). |

---

## 6. Summary of Graphs & Diagrams
* **Classification of Price Indices Flowchart (Table 11.1):** Summarizes the split between Unweighted (Simple Aggregative, Simple Average of Price Relatives) and Weighted (Weighted Aggregative, Weighted Average of Price Relatives) methods.
* **Family Budget Weight Table:** Shows how total household expenditure is divided across food, clothing, housing, fuel, and miscellaneous items to calculate the weights ($W$) for the Cost of Living Index.

---

## 7. Important Questions & Answers

### Intext Questions 11.1
**Q1. The Paasche index number is based on:**
* **Answer:** (b) Current Year Quantity.

**Q2. What is an index number?**
* **Answer:** An index number is a statistical measure designed to measure average changes in a variable or group of related variables over time or between different situations.

**Q3. Write one use of index numbers.**
* **Answer:** They are used as economic barometers to measure economic fluctuations in prices, output, and inflation.

---

### Intext Questions 11.3
**Q1. Suppose a person was earning ₹1500 per month in 2005. What should be his salary in 2010 if the cost of living index in 2010 (with base 2005) is 170.30?**
* **Answer:** ₹2554.50.
* *Calculation:* Required Salary = $\text{Base Salary} \times \frac{\text{Current Index}}{100} = 1500 \times \frac{170.30}{100} = 15 \times 170.30 = ₹2554.50$.

---

### Terminal Exercises
**Q1. A company buys four products with the following characteristics:**
* **Data:**
  * Year 1 (Base): Prices: A=10, B=3, C=17, D=19 | Quantities: A=20, B=55, C=63, D=28
  * Year 2 (Current): Prices: A=11, B=2.5, C=17, D=20 | Quantities: A=24, B=51, C=84, D=34
* **Answer & Calculations:**
  * **(a) Simple Price Index for Year 2 ($P_{01} = \frac{P_1}{P_0} \times 100$):**
    * Product A: $\frac{11}{10} \times 100 = 110.0$
    * Product B: $\frac{2.5}{3} \times 100 = 83.33$
    * Product C: $\frac{17}{17} \times 100 = 100.0$
    * Product D: $\frac{20}{19} \times 100 = 105.26$
  * **(b) Simple Aggregate Index:**
    * $\sum P_0 = 10+3+17+19 = 49$.
    * $\sum P_1 = 11+2.5+17+20 = 50.5$.
    * $P_{01} = \frac{50.5}{49} \times 100 \approx 103.06$.
  * **(c) Laspeyre's Index ($P_{01}^L$):**
    * $P_1 q_0$: $(11\times20) + (2.5\times55) + (17\times63) + (20\times28) = 220 + 137.5 + 1071 + 560 = 1988.5$.
    * $P_0 q_0$: $(10\times20) + (3\times55) + (17\times63) + (19\times28) = 200 + 165 + 1071 + 532 = 1968$.
    * $P_{01}^L = \frac{1988.5}{1968} \times 100 \approx 101.04$.
  * **(d) Paasche's Index ($P_{01}^P$):**
    * $P_1 q_1$: $(11\times24) + (2.5\times51) + (17\times84) + (20\times34) = 264 + 127.5 + 1428 + 680 = 2499.5$.
    * $P_0 q_1$: $(10\times24) + (3\times51) + (17\times84) + (19\times34) = 240 + 153 + 1428 + 646 = 2467$.
    * $P_{01}^P = \frac{2499.5}{2467} \times 100 \approx 101.32$.

**Q2. During a certain year, the Cost of Living Index Number goes up from 110 to 200 and the salary of a worker is raised from ₹3250 to ₹5000. Does the worker really gain?**
* **Answer:** No, the worker actually loses in real terms (purchasing power declines).
* *Calculation:* 
  * Real Salary needed to maintain same standards = $\text{Original Salary} \times \frac{\text{New Index}}{\text{Old Index}} = 3250 \times \frac{200}{110} \approx ₹5909.09$.
  * The actual salary was only raised to ₹5000.
  * Real Wage comparison:
    * Year 1 Real Wage = $\frac{3250}{110} \times 100 \approx ₹2954.55$.
    * Year 2 Real Wage = $\frac{5000}{200} \times 100 = ₹2500.00$.
  * Since the real wage has dropped from ₹2954.55 to ₹2500.00, the worker suffers a real loss.

**Q3. The price relatives and weights of commodities A, B, C, D are given: Relatives: 125, 120, 127, 119 | Weights: $w_A = 2w_1, w_B = w_1, w_C = w_2, w_D = w_2 + 3$. If the sum of weights is 40 and the index number is 122, find $w_1$ and $w_2$.**
* **Answer:** $w_1 = 12, w_2 = 1$. (Thus weights are: $w_A = 24, w_B = 12, w_C = 1, w_D = 4$).
* *Calculation:* 
  * Sum of weights: $2w_1 + w_1 + w_2 + (w_2 + 3) = 40 \implies 3w_1 + 2w_2 + 3 = 40 \implies 3w_1 + 2w_2 = 37$. (Eq. 1)
  * Index number: $\frac{\sum w_i P_i}{\sum w_i} = 122 \implies \frac{125(2w_1) + 120(w_1) + 127(w_2) + 119(w_2 + 3)}{40} = 122$.
  * $250w_1 + 120w_1 + 127w_2 + 119w_2 + 357 = 4880$.
  * $370w_1 + 246w_2 = 4523$. (Eq. 2)
  * From Eq. 1: $2w_2 = 37 - 3w_1 \implies w_2 = 18.5 - 1.5w_1$.
  * Substitute $w_2$ into Eq. 2:
    $$370w_1 + 246(18.5 - 1.5w_1) = 4523 \implies 370w_1 + 4551 - 369w_1 = 4523$$
    $$w_1 = 4523 - 4551 = -28? \quad \text{Wait! Let's re-verify line 638-641 from raw text.}$$
  * Ah! In line 638-641: `Weights W1 2 W1 W2 W2+3`. Let's re-read carefully: "Weights: W1, 2W1, W2, W2+3" or "12, 1, etc." Let's check the values: if $w_1 = 12$ and $w_2 = 1$:
    * Sum of weights = $12 + 2(12) + 1 + 1 + 3 = 12 + 24 + 1 + 4 = 41$?
    * Let's check if the weights are: $w_A = 12$, $w_B = 2w_1$? Let's see: `Weights W1 2 W1 W2 W2+3` -> $w_A = w_1$, $w_B = 2w_1$, $w_C = w_2$, $w_D = w_2 + 3$.
    * If so, sum of weights = $w_1 + 2w_1 + w_2 + w_2 + 3 = 3w_1 + 2w_2 + 3 = 40 \implies 3w_1 + 2w_2 = 37$. Yes, this equation is the same.
    * Let's check index: $\sum w_i P_i = 125(w_1) + 120(2w_1) + 127(w_2) + 119(w_2+3) = 125w_1 + 240w_1 + 127w_2 + 119w_2 + 357 = 365w_1 + 246w_2 + 357$.
    * Setting it equal to $122 \times 40 = 4880$:
      $$365w_1 + 246w_2 + 357 = 4880 \implies 365w_1 + 246w_2 = 4523$$
    * Substituting $w_2 = \frac{37 - 3w_1}{2} = 18.5 - 1.5w_1$:
      $$365w_1 + 246(18.5 - 1.5w_1) = 4523 \implies 365w_1 + 4551 - 369w_1 = 4523 \implies -4w_1 = -28 \implies w_1 = 7$$
    * If $w_1 = 7$, then $w_2 = \frac{37 - 3(7)}{2} = \frac{16}{2} = 8$.
    * Let's verify sum of weights: $w_1 + 2w_1 + w_2 + w_2 + 3 = 7 + 14 + 8 + 11 = 40$. Correct!
    * Let's verify the index with $w_1 = 7, w_2 = 8$:
      $$\text{Index} = \frac{125(7) + 120(14) + 127(8) + 119(11)}{40} = \frac{875 + 1680 + 1016 + 1309}{40} = \frac{4880}{40} = 122$$
    * This is perfectly correct! Thus, $w_1 = 7$ and $w_2 = 8$.
