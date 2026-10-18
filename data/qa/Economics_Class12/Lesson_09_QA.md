# Lesson 09: Measures of Dispersion — Q&A Bank

This Q&A Bank covers measures of dispersion, including absolute and relative measures (Range, Quartile Deviation, Mean Deviation, Standard Deviation, Coefficient of Variation) and the Lorenz Curve.

---

## I. Multiple Choice Questions (MCQs)

### Q1. If the dispersion of a series is expressed in terms of the original units of the series (such as kilograms, rupees, or meters), it is classified as a:
A) Relative measure of dispersion  
B) Coefficient of dispersion  
C) Absolute measure of dispersion  
D) Unitless measure of dispersion  

**Answer:** C  
**Explanation:** When dispersion is calculated and expressed in the same units as the original observations (e.g., standard deviation in kilograms), it is called an absolute measure of dispersion. Relative measures (like coefficients) are unitless and expressed in ratios or percentages to make comparisons across different series possible.

---

### Q2. Which of the following is a relative measure of dispersion based on the upper and lower quartiles?
A) Quartile Deviation  
B) Semi-Inter Quartile Range  
C) Coefficient of Quartile Deviation  
D) Inter-Quartile Range  

**Answer:** C  
**Explanation:** Quartile Deviation and Semi-Inter Quartile Range are absolute measures expressed in original units. The Coefficient of Quartile Deviation, defined as $\frac{Q_3 - Q_1}{Q_3 + Q_1}$, is the relative measure.

---

### Q3. If every observation in a dataset is increased by a constant value of 5, what happens to the Standard Deviation (S.D.) of the data?
A) The S.D. increases by 5  
B) The S.D. decreases by 5  
C) The S.D. remains unchanged  
D) The S.D. is multiplied by 5  

**Answer:** C  
**Explanation:** Standard Deviation is independent of the change of origin. This means adding or subtracting a constant value to every observation does not change the spread of the data, so the S.D. remains exactly the same.

---

### Q4. The Lorenz Curve is a graphical method used to study:
A) Correlation between two variables  
B) Central tendency of a population  
C) Dispersion and inequality of income, wealth, or distribution  
D) Frequency distribution in bar charts  

**Answer:** C  
**Explanation:** The Lorenz Curve is a cumulative percentage curve designed to measure and graphically display the degree of inequality or concentration in a distribution, particularly for income, wealth, or population distribution.

---

### Q5. The formula for the Coefficient of Variation (C.V.) is:
A) $\frac{\bar{X}}{\sigma} \times 100$  
B) $\frac{\sigma}{\bar{X}} \times 100$  
C) $\frac{Q.D.}{\text{Median}} \times 100$  
D) $\frac{\sigma}{\text{Median}} \times 100$  

**Answer:** B  
**Explanation:** The Coefficient of Variation (C.V.) is a relative measure of standard deviation expressed as a percentage of the arithmetic mean: $C.V. = \frac{\sigma}{\bar{X}} \times 100$ (where $\sigma$ is the standard deviation and $\bar{X}$ is the mean).

---

## II. Short Answer Questions

### Q6. Define "Dispersion" and explain why measures of central tendency alone are insufficient to describe a series.
**Answer:**  
**Dispersion** refers to the extent to which the values in a distribution differ or scatter around the average (central tendency) of the distribution.  
An average (mean, median, or mode) only summarizes the data into a single representative value. It does not tell us how individual items are scattered. For example, two groups of students can have the same mean mark of 50. In Group A, all students scored 50, while in Group B, scores ranged from 0 to 100. Measures of dispersion are necessary to show the variability or stability of the data.

---

### Q7. Distinguish between Absolute and Relative measures of dispersion.
**Answer:**  
*   **Absolute Measures of Dispersion:** Expressed in the same units as the original data (e.g., Rs., kg, or liters). They are not suitable for comparing two series with different units (e.g., comparing height in cm and weight in kg) or series with vastly different scales. Examples: Range, Standard Deviation.
*   **Relative Measures of Dispersion (Coefficients):** Expressed as ratios or percentages and are completely unitless. They are designed to compare dispersion between two or more series. Examples: Coefficient of Range, Coefficient of Variation (C.V.).

---

### Q8. Define Range and its Coefficient. State one major limitation of Range.
**Answer:**  
*   **Range (R)** is the difference between the largest value ($L$) and the smallest value ($S$) in a distribution:  
    $$R = L - S$$
*   **Coefficient of Range** is its relative measure:  
    $$\text{Coefficient of Range} = \frac{L - S}{L + S}$$
*   **Limitation:** It is based only on the two extreme values ($L$ and $S$) and completely ignores the distribution of the rest of the observations in between. A single extreme outlier will drastically change the range.

---

### Q9. Explain Quartile Deviation (QD) and write its formula and its coefficient.
**Answer:**  
**Quartile Deviation (QD)**, also known as the **Semi-Inter Quartile Range**, is half of the difference between the third quartile ($Q_3$) and the first quartile ($Q_1$). It measures the spread of the middle $50\%$ of the observations.  
*   **Formula (QD):**  
    $$Q.D. = \frac{Q_3 - Q_1}{2}$$
*   **Coefficient of Quartile Deviation:**  
    $$\text{Coefficient of Q.D.} = \frac{Q_3 - Q_1}{Q_3 + Q_1}$$

---

### Q10. What is Mean Deviation (MD)? Why do we ignore positive and negative signs in its calculation?
**Answer:**  
**Mean Deviation** is the arithmetic average of the absolute deviations of observations from an average (usually the median or mean).  
We ignore the algebraic signs (treating all deviations as positive, using absolute values $|d|$) because the algebraic sum of deviations from the actual mean is always zero. If we do not ignore the signs, the positive and negative deviations would cancel each other out, resulting in a sum of zero, making it impossible to compute an average deviation.

---

## III. Long Answer Questions

### Q11. Discuss Standard Deviation (S.D.) as the most reliable measure of dispersion. Detail the four methods of calculating S.D. for an individual series, giving formulas.
**Answer:**  
**Standard Deviation (S.D. or $\sigma$)** is the positive square root of the arithmetic mean of the squared deviations of observations from their actual mean. It is the most robust measure of dispersion because it is based on all observations, squared deviations remove sign issues mathematically without arbitrary adjustments, and it is widely used in advanced statistical analysis.

**Methods of Calculation for Individual Series ($N$ observations of $X$):**

1.  **Actual Mean Method:**  
    First, find the actual mean $\bar{X}$. Take deviations $x = X - \bar{X}$ and square them.  
    $$\sigma_x = \sqrt{\frac{\Sigma (X - \bar{X})^2}{N}}$$

2.  **Assumed Mean Method:**  
    Used when the actual mean is a fraction. Take deviations $d = X - A$ from an assumed mean $A$.  
    $$\sigma_x = \sqrt{\frac{\Sigma d^2}{N} - \left(\frac{\Sigma d}{N}\right)^2}$$

3.  **Direct Method:**  
    Calculates deviations directly from zero (i.e., using raw values of $X$).  
    $$\sigma_x = \sqrt{\frac{\Sigma X^2}{N} - (\bar{X})^2}$$

4.  **Step Deviation Method:**  
    Deviations from the assumed mean ($d = X - A$) are divided by a common factor $c$ to get $d' = \frac{X - A}{c}$.  
    $$\sigma_x = \sqrt{\frac{\Sigma d'^2}{N} - \left(\frac{\Sigma d'}{N}\right)^2} \times c$$

---

### Q12. Explain the steps to calculate Standard Deviation for a continuous frequency distribution using the Step Deviation Method. Include the formula.
**Answer:**  
For a continuous frequency distribution with class intervals and frequencies ($f$), the Step Deviation Method simplifies calculations.

**Steps:**
1.  Find the mid-points ($m$) of each class interval.
2.  Choose an assumed mean $A$ from the mid-points (preferably near the center).
3.  Calculate deviations of mid-points from the assumed mean: $d = m - A$.
4.  Divide these deviations by the class width (or common factor) $c$ to obtain step deviations: $d' = \frac{m - A}{c}$.
5.  Multiply step deviations by frequencies to construct a column for $fd'$. Sum this column to get $\Sigma fd'$.
6.  Multiply $fd'$ by $d'$ to construct a column for $fd'^2$. Sum this column to get $\Sigma fd'^2$.
7.  Apply the Step Deviation formula:  
    $$\sigma_x = \sqrt{\frac{\Sigma fd'^2}{\Sigma f} - \left(\frac{\Sigma fd'}{\Sigma f}\right)^2} \times c$$  
    *(Where $c$ is the class interval width, and $\Sigma f = N$ is the total frequency).*

---

### Q13. Describe the Lorenz Curve. Explain the steps involved in its construction and show how it is interpreted using the "Line of Equal Distribution".
**Answer:**  
The **Lorenz Curve** is a graphical method for studying dispersion and inequality. It plots the cumulative percentages of a dependent variable (like national income, wealth, or land area) against the cumulative percentages of an independent variable (like population).

**Steps in Construction:**
1.  Calculate the mid-points or values of the variables and find cumulative sums. Convert them into cumulative percentages.
2.  Find cumulative frequencies and convert them into cumulative percentages.
3.  Draw a square diagram where both axes range from $0\%$ to $100\%$.
4.  Plot cumulative population percentages on the X-axis and cumulative income/wealth percentages on the Y-axis.
5.  Draw a diagonal line from $(0,0)$ to $(100,100)$. This $45^\circ$ line is called the **Line of Equal Distribution**. It represents perfect equality (e.g., $20\%$ of population has $20\%$ of income).
6.  Plot the actual cumulative percentage coordinates and join them with a smooth curve to get the Lorenz Curve.

**Interpretation:**
*   The area between the Lorenz Curve and the Line of Equal Distribution is the **inequality gap**.
*   The closer the Lorenz Curve is to the $45^\circ$ line, the lower the dispersion (more equal distribution).
*   The farther the curve bend is from the line, the higher the dispersion (more inequality).

---

## IV. Numerical and Graphical Questions

### Q14. Find the Quartile Deviation and its Coefficient from the following wages (in Rs.) of 7 workers:
`1200, 700, 1500, 1000, 1900, 1700, 2500`

**Solution:**  
**Step 1: Arrange data in ascending order:**  
`700, 1000, 1200, 1500, 1700, 1900, 2500`  
Here, $N = 7$.

**Step 2: Find first quartile ($Q_1$):**  
*   Position = size of $\frac{N+1}{4}$-th item = $\frac{7+1}{4} = 2$-nd item.
*   Value of $Q_1$ = **Rs. 1,000**.

**Step 3: Find third quartile ($Q_3$):**  
*   Position = size of $\frac{3(N+1)}{4}$-th item = $3 \times 2 = 6$-th item.
*   Value of $Q_3$ = **Rs. 1,900**.

**Step 4: Calculate Quartile Deviation (Q.D.):**  
$$Q.D. = \frac{Q_3 - Q_1}{2} = \frac{1900 - 1000}{2} = \frac{900}{2} = \text{Rs. } 450$$

**Step 5: Calculate Coefficient of Q.D.:**  
$$\text{Coefficient of Q.D.} = \frac{Q_3 - Q_1}{Q_3 + Q_1} = \frac{1900 - 1000}{1900 + 1000} = \frac{900}{2900} = 0.31$$

**Results:**  
*   Quartile Deviation = Rs. 450  
*   Coefficient of Q.D. = 0.31  

---

### Q15. Calculate the Standard Deviation and Coefficient of Variation for the following continuous distribution of marks:

| Class Interval | Frequency ($f$) |
| :--- | :---: |
| 0–10 | 2 |
| 10–20 | 4 |
| 20–30 | 8 |
| 30–40 | 4 |
| 40–50 | 2 |

**Solution:**  
Let us use the Step Deviation method. Let assumed mean $A = 25$, and class width $c = 10$.

| Marks | Mid-point ($m$) | Frequency ($f$) | $d = m - 25$ | $d' = \frac{m-25}{10}$ | $fd'$ | $fd'^2$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **0–10** | 5 | 2 | -20 | -2 | -4 | 8 |
| **10–20** | 15 | 4 | -10 | -1 | -4 | 4 |
| **20–30** | 25 | 8 | 0 | 0 | 0 | 0 |
| **30–40** | 35 | 4 | 10 | 1 | 4 | 4 |
| **40–50** | 45 | 2 | 20 | 2 | 4 | 8 |
| **Total** | | **$N = 20$** | | | **$\Sigma fd' = 0$** | **$\Sigma fd'^2 = 24$** |

**1. Calculate Mean ($\bar{X}$):**  
$$\bar{X} = A + \left(\frac{\Sigma fd'}{N} \times c\right) = 25 + \left(\frac{0}{20} \times 10\right) = 25$$

**2. Calculate Standard Deviation ($\sigma$):**  
$$\sigma = \sqrt{\frac{\Sigma fd'^2}{N} - \left(\frac{\Sigma fd'}{N}\right)^2} \times c$$  
$$\sigma = \sqrt{\frac{24}{20} - 0} \times 10 = \sqrt{1.2} \times 10 \approx 1.0954 \times 10 = 10.95$$

**3. Calculate Coefficient of Variation (C.V.):**  
$$C.V. = \frac{\sigma}{\bar{X}} \times 100 = \frac{10.95}{25} \times 100 = 43.8\%$$

**Results:**  
*   Arithmetic Mean = 25  
*   Standard Deviation = 10.95  
*   Coefficient of Variation = 43.8%  

---

### Q16. Plot the Lorenz Curves for two companies, A and B, based on the following cumulative shares of income against population, and determine which firm has more inequality:
*   **Company A:** (20% pop, 5% inc); (40% pop, 15% inc); (60% pop, 30% inc); (80% pop, 55% inc); (100% pop, 100% inc).
*   **Company B:** (20% pop, 2% inc); (40% pop, 8% inc); (60% pop, 18% inc); (80% pop, 40% inc); (100% pop, 100% inc).

**Solution Description:**  
1.  **Plotting:** We plot cumulative population on the X-axis and cumulative income share on the Y-axis. We draw the $45^\circ$ line of equal distribution connecting $(0,0)$ to $(100,100)$.
2.  **Mapping Company A:** Plot points $(20, 5)$, $(40, 15)$, $(60, 30)$, $(80, 55)$, and $(100, 100)$. Draw the curve.
3.  **Mapping Company B:** Plot points $(20, 2)$, $(40, 8)$, $(60, 18)$, $(80, 40)$, and $(100, 100)$. Draw the curve.
4.  **Analysis:**
    *   For Company A: The curve is relatively close to the diagonal line. At $60\%$ population, the income share is $30\%$ (gap of $30\%$).
    *   For Company B: The curve bends much further away from the diagonal line. At $60\%$ population, the income share is only $18\%$ (gap of $42\%$).
*   **Conclusion:** The Lorenz Curve for Company B lies further away from the Line of Equal Distribution than the curve for Company A. Therefore, **Company B has a higher degree of income inequality** than Company A.

---

## V. Higher-Order Thinking Skills (HOTS) Questions

### Q17. "Two factories, X and Y, have the same average daily wage of Rs. 300. The Standard Deviation of wages in Factory X is Rs. 30, and in Factory Y is Rs. 90. (a) In which factory is there greater wage disparity? (b) Which factory provides more consistent income to its workers? Justify."
**Answer:**  
Given:
*   $\bar{X}_X = \bar{X}_Y = \text{Rs. } 300$
*   $\sigma_X = \text{Rs. } 30$, $\sigma_Y = \text{Rs. } 90$

**(a) Greater Wage Disparity:**  
Wage disparity is measured by dispersion. Since Factory Y has a much higher Standard Deviation (Rs. 90) than Factory X (Rs. 30), it indicates that wages in Factory Y are highly scattered. Some workers earn very high wages and others very low. Thus, **Factory Y has greater wage disparity**.

**(b) More Consistent Income:**  
Consistency is measured by a lower standard deviation (or Coefficient of Variation).
*   $C.V._X = \frac{30}{300} \times 100 = 10\%$
*   $C.V._Y = \frac{90}{300} \times 100 = 30\%$
Since Factory X has a lower Coefficient of Variation ($10\%$ vs. $30\%$), its wages are much more clustered around the mean. Therefore, **Factory X provides more consistent and stable incomes** to its workers.

---

### Q18. Show mathematically why Standard Deviation is considered superior to Mean Deviation in terms of algebraic properties and sensitivity.
**Answer:**  
Standard Deviation is mathematically superior to Mean Deviation for two main reasons:
1.  **Treatment of Signs:** Mean Deviation ignores positive and negative signs by taking absolute values ($|d|$), which is mathematically artificial and lacks rigorous algebraic justification. Standard Deviation resolves the sign problem by squaring the deviations ($(X-\bar{X})^2$). Squares of both positive and negative values are positive, which is mathematically sound.
2.  **Capability for Further Algebraic Treatment:** The Standard Deviation can be used for advanced statistical operations (e.g., calculating combined standard deviations, coefficients of correlation, standard error, regression analysis). Mean Deviation cannot be algebraically manipulated in this manner.
3.  **Sum of Squares Property:** In mathematics, the sum of squared deviations of items is a minimum when taken from the arithmetic mean, i.e., $\Sigma(X - \bar{X})^2 < \Sigma(X - A)^2$ (where $A$ is any value other than the mean). This provides Standard Deviation with a stable, unique mathematical foundation.

---

### Q19. In a country, the Gini Coefficient (which is calculated based on the Lorenz Curve) increased from 0.32 in the year 2010 to 0.48 in the year 2025. Explain the economic implications of this change on the Lorenz Curve and the population's welfare.
**Answer:**  
The Gini Coefficient is the ratio of the area between the Lorenz Curve and the Line of Equal Distribution to the total area under the Line of Equal Distribution.
*   **Implication on Lorenz Curve:** An increase in the Gini Coefficient from $0.32$ to $0.48$ means the Lorenz Curve has bent **further away** from the $45^\circ$ line of equal distribution. The inequality gap area has expanded.
*   **Socioeconomic Implications on Welfare:**
    1.  **Rising Income Inequality:** A larger share of national income is now concentrated in the hands of a small percentage of wealthy citizens (the top deciles), while the majority of the population (the lower deciles) has seen their share of income shrink.
    2.  **Reduced Social Welfare:** Despite possible economic growth (rising GDP), the typical citizen's welfare may have declined, as the benefits of growth were not distributed equitably, potentially increasing relative poverty and social tension.

## 📚 Part 2: Additional Exam Practice Questions & Answers
### Q16. What is the difference between absolute and relative measures of dispersion?
**Answer:** Absolute measures (like Range, Standard Deviation) are expressed in the original units of data, while relative measures (like Coefficient of Variation) are pure numbers independent of units, used for comparison.

### Q17. Calculate the Range and its coefficient for the numbers: 12, 25, 40, 8, 18.
**Answer:** 
* Largest value ($L$) = 40, Smallest value ($S$) = 8
* $	ext{Range} = L - S = 40 - 8 = 32$
* $	ext{Coefficient of Range} = rac{L-S}{L+S} = rac{32}{48} = 0.67$

### Q18. Discuss the importance of the Lorenz Curve.
**Answer:** The Lorenz Curve is a cumulative percentage curve used to measure the inequality of wealth and income distribution. The closer the curve is to the 45-degree Line of Equal Distribution, the lower the inequality.
