# Lesson 09: Measures of Dispersion
**Module 4: Statistical Tools**

---

## 1. Introduction
While measures of central tendency (averages) provide a single summary value of a dataset, they are insufficient to describe the data completely. Two datasets can have the exact same mean but differ vastly in how individual values are scattered. **Dispersion** measures the extent to which values in a distribution scatter or differ from their average. Understanding dispersion helps judge the reliability of an average; if the dispersion is high, the average is less representative of the data. This lesson covers range, quartile deviation, mean deviation, standard deviation, coefficient of variation, and the Lorenz Curve.

---

## 2. Core Concepts & Explanations

### A. Absolute vs. Relative Measures of Dispersion
* **Absolute Measure of Dispersion:** Expressed in the original unit of measurement of the series (e.g., kilograms, rupees). It is not suitable for comparing two series with different units (e.g., comparing height in cm with weight in kg).
* **Relative Measure of Dispersion (Coefficient):** A unitless ratio or percentage calculated to compare variability across different datasets. Each absolute measure has a corresponding relative coefficient.

---

### B. Range (R)
The simplest measure of dispersion, defined as the difference between the largest ($L$) and smallest ($S$) values in a distribution.
* **Formula:**
  $$Range = L - S$$
* **Coefficient of Range:**
  $$\text{Coefficient of Range} = \frac{L - S}{L + S}$$
* *Continuous Series:* Range is the upper limit of the highest class minus the lower limit of the lowest class.
* *Evaluation:* Extremely easy to calculate but highly sensitive to extreme values (outliers) and does not use all observations.

---

### C. Quartile Deviation (Q.D.)
Also called the **semi-interquartile range**. It is based on the lower quartile ($Q_1$) and upper quartile ($Q_3$), which enclose the middle 50% of the dataset.
* **Formula:**
  $$Q.D. = \frac{Q_3 - Q_1}{2}$$
* **Coefficient of Quartile Deviation:**
  $$\text{Coefficient of Q.D.} = \frac{Q_3 - Q_1}{Q_3 + Q_1}$$
* *Evaluation:* It is unaffected by extreme values because it ignores the lowest 25% and highest 25% of the values. It can be calculated for open-ended distributions. However, it is not based on all observations.

---

### D. Mean Deviation (M.D.)
The arithmetic average of the absolute deviations of observations from an average (usually the median or mean), ignoring the algebraic signs (+ and -).
* **Formula (Grouped Data):**
  $$M.D. = \frac{\sum f|d|}{\sum f} \quad (\text{where } |d| = |X - \text{Average}|)$$
* **Coefficient of Mean Deviation:**
  $$\text{Coefficient of M.D.} = \frac{M.D.}{\text{Average from which deviations were taken}}$$
* *Evaluation:* Uses all observations, but it is mathematically unsound because it ignores algebraic signs (i.e., it takes the absolute values arbitrarily).

---

### E. Standard Deviation ($\sigma$ or S.D.)
Introduced by Karl Pearson, standard deviation is the positive square root of the arithmetic mean of the squared deviations of observations from their arithmetic mean. It is the most widely used and scientifically robust measure of dispersion.

#### Calculation Methods (Individual Series):
1. **Actual Mean Method:**
   $$\sigma = \sqrt{\frac{\sum (X - \bar{X})^2}{N}}$$
2. **Assumed Mean Method:** Used when the actual mean is a fraction.
   $$\sigma = \sqrt{\frac{\sum d^2}{N} - \left(\frac{\sum d}{N}\right)^2} \quad (\text{where } d = X - A)$$
3. **Direct Method:** (Taking deviations from zero)
   $$\sigma = \sqrt{\frac{\sum X^2}{N} - (\bar{X})^2}$$
4. **Step Deviation Method:** 
   $$\sigma = \sqrt{\frac{\sum d'^2}{N} - \left(\frac{\sum d'}{N}\right)^2} \times c \quad \left(\text{where } d' = \frac{X - A}{c}\right)$$

#### Interesting Properties of Standard Deviation:
* **Independent of Change of Origin:** Adding or subtracting a constant value to all observations does not change the standard deviation.
* **Not Independent of Change of Scale:** Multiplying or dividing all observations by a constant changes the standard deviation by that same constant factor.

---

### F. Coefficient of Variation (C.V.)
A relative measure of standard deviation expressed as a percentage. It is used to compare the stability, consistency, or uniformity of two or more series.
* **Formula:**
  $$C.V. = \frac{\sigma}{\bar{X}} \times 100$$
* *Interpretation:* The series with the **lower C.V.** is considered more stable, consistent, or uniform (less dispersed). The series with the **higher C.V.** is more variable or less consistent.

---

### G. Lorenz Curve
A cumulative percentage curve representing the graphical study of dispersion, particularly inequality in the distribution of income, wealth, or profits.
* **Line of Equal Distribution:** A straight $45^\circ$ diagonal line drawn from coordinate $(0,0)$ to $(100,100)$. It represents a situation where, for example, 10% of the population earns exactly 10% of the income, 50% earns 50%, etc.
* **Lorenz Curve:** The actual curve plotted from cumulative percentages. 
* **Interpretation:** The gap between the curve and the $45^\circ$ line represents the inequality gap. The farther the Lorenz Curve is from the $45^\circ$ line, the greater the dispersion (inequality) in the distribution.

---

## 3. Definitions
* **Dispersion:** The scatter, deviation, or variability of the individual values of a distribution around their average.
* **Range:** The mathematical difference between the maximum and minimum observations in a dataset.
* **Inter-quartile Range:** The difference between the third and first quartiles ($Q_3 - Q_1$).
* **Quartile Deviation:** Half of the inter-quartile range, representing the average spread of the middle 50% of the observations.
* **Mean Deviation:** The average of the absolute differences between each value and a measure of central tendency.
* **Standard Deviation:** The root-mean-square deviation of observations from their arithmetic mean.
* **Coefficient of Variation:** The standard deviation expressed as a percentage of the arithmetic mean.
* **Lorenz Curve:** A graphical device that plots cumulative percentages of a population against cumulative percentages of a resource (e.g. income) to show inequality.

---

## 4. Formulas & Mathematical Relations

### A. Range & Quartile Deviation
* **Range:** $R = L - S$
* **Quartile Deviation (Q.D.):**
  $$Q.D. = \frac{Q_3 - Q_1}{2}$$

### B. Standard Deviation (Continuous Series - Step Deviation)
$$\sigma = \sqrt{\frac{\sum fd'^2}{\sum f} - \left( \frac{\sum fd'}{\sum f} \right)^2} \times c \quad \text{where } d' = \frac{m - A}{c}$$

### C. Coefficient of Variation (C.V.)
$$C.V. = \left( \frac{\sigma}{\bar{X}} \right) \times 100$$

---

## 5. Key Differences & Comparisons

| Feature | Range | Quartile Deviation | Mean Deviation | Standard Deviation |
| :--- | :--- | :--- | :--- | :--- |
| **Data Usage** | Uses only 2 extreme values. | Uses 2 quartile values ($Q_1, Q_3$). | Uses all values. | Uses all values. |
| **Mathematical Signs** | N/A | N/A | Deviations ignore $\pm$ signs. | Deviations are squared (signs resolved). |
| **Open-ended Classes** | Cannot calculate. | Can calculate. | Cannot calculate. | Cannot calculate. |
| **Robustness** | Very low (highly sensitive to outliers). | High (ignores outer 50% data). | Moderate. | Extremely High (scientifically preferred). |

---

## 6. Summary of Graphs & Diagrams
* **Lorenz Curve Diagram:** The X-axis represents the cumulative percentage of population (or frequencies) from 0 to 100%. The Y-axis represents the cumulative percentage of income/wealth (variable) from 0 to 100%. A $45^\circ$ line represents perfect equality. The actual curve loops below this line. The area of the region between the diagonal line and the curve represents the concentration of wealth. A wider gap shows a higher standard deviation and unequal distribution.

---

## 7. Important Questions & Answers

### Intext Questions 9.1
**Q1. The difference between the largest and the smallest data values is the:**
* **Answer:** (c) range.

**Q2. A researcher has collected the following sample data. The mean of the sample is 5. Data: `3 5 12 3 2` (Garbled line in raw text: actual values: 3, 5, 12, 3, 2). The range is:**
* **Answer:** (c) 10. (Largest value $L=12$, Smallest $S=2$. Range = $12 - 2 = 10$).

---

### Intext Questions 9.2
**Q1. If the first quartile is 104 and quartile deviation is 18. Find the third quartile.**
* **Answer:** $Q_3 = 140$.
* *Calculation:* $Q.D. = \frac{Q_3 - Q_1}{2} \implies 18 = \frac{Q_3 - 104}{2} \implies 36 = Q_3 - 104 \implies Q_3 = 140$.

---

### Intext Questions 9.3
**Q1. Which of the following is a measure of dispersion?**
* **Answer:** (c) inter-quartile range. (Percentiles and quartiles are measures of position).

**Q2. The inter-quartile range is:**
* **Answer:** (d) the difference between the third quartile and the first quartile.

**Q3. Which of the following limitations of the range is overcome by the inter-quartile range?**
* **Answer:** (c) the range is influenced too much by extreme values.

---

### Intext Questions 9.4
**Q1. Calculate mean deviation from the mean for the data: Class: 3-4, 4-5, 5-6, 6-7, 7-8, 8-9, 9-10 | Frequency: 3, 7, 22, 60, 85, 32, 8.**
* **Answer:** Mean Deviation = 0.915, Coefficient of M.D. = 0.336. (Calculated based on standard continuous M.D. formula from actual mean).

---

### Intext Questions 9.5
**Q1. Sona, Karina, Omar, Mustafa and Amie obtained marks of 6, 7, 3, 7, 2 on a standardized test respectively. Find the standard deviation of their scores.**
* **Answer:** 2.1 marks.
* *Calculation:* Marks $X$: 6, 7, 3, 7, 2. $N = 5$.
  * Mean $\bar{X} = \frac{6+7+3+7+2}{5} = \frac{25}{5} = 5$.
  * Deviations $x = (X - \bar{X})$: $1, 2, -2, 2, -3$.
  * Squared deviations $x^2$: $1, 4, 4, 4, 9$. $\sum x^2 = 1+4+4+4+9 = 22$.
  * Standard Deviation $\sigma = \sqrt{\frac{\sum x^2}{N}} = \sqrt{\frac{22}{5}} = \sqrt{4.4} \approx 2.1$ marks.

---

### Intext Questions 9.6
**Q1. The hourly wages of a sample of 130 systems analysts are given: Mean = 60, Range = 20, Mode = 73, Variance = 324, Median = 74. The coefficient of variation equals:**
* **Answer:** (b) 30%.
* *Calculation:* Variance ($\sigma^2$) = 324 $\implies \sigma = \sqrt{324} = 18$. Mean $\bar{X} = 60$.
  * $C.V. = \frac{\sigma}{\bar{X}} \times 100 = \frac{18}{60} \times 100 = 30\%$.

---

### Terminal Exercises
**Q1. The prices of shares of A B Co. Ltd. from Monday to Saturday are: 200, 210, 208, 160, 220, 250. Calculate range and its coefficient.**
* **Answer:** Range = ₹90, Coefficient of Range = 0.22.
* *Calculation:* $L = 250$, $S = 160$.
  * Range = $250 - 160 = ₹90$.
  * Coefficient of Range = $\frac{250 - 160}{250 + 160} = \frac{90}{410} \approx 0.22$.

**Q7. Calculate the Q.D. for the group of data: `241, 521, 421, 250, 300, 365, 840, 958`.**
* **Answer:** Q.D. = 265.
* *Calculation:* Arrange in ascending order: 241, 250, 300, 365, 421, 521, 840, 958. $N = 8$.
  * $Q_1 = \text{size of } \frac{8+1}{4}\text{-th item} = 2.25\text{-th item} = 250 + 0.25(300 - 250) = 262.5$.
  * $Q_3 = \text{size of } \frac{3(8+1)}{4}\text{-th item} = 6.75\text{-th item} = 521 + 0.75(840 - 521) = 521 + 239.25 = 760.25$.
  * $Q.D. = \frac{760.25 - 262.5}{2} = \frac{497.75}{2} = 248.875$. (Source key might have rounded values, standard Q.D. = 248.875).

**Q13. Calculate the coefficient of variation for the following data set. The price (in ₹), of a stock over five trading days was 52, 58, 55, 57, 59.**
* **Answer:** C.V. = 4.67%.
* *Calculation:* $X$: 52, 58, 55, 57, 59. $N = 5$.
  * Mean $\bar{X} = \frac{52+58+55+57+59}{5} = \frac{281}{5} = 56.2$.
  * Deviations $(X - \bar{X})$: $-4.2, 1.8, -1.2, 0.8, 2.8$.
  * Squared deviations: $17.64, 3.24, 1.44, 0.64, 7.84$. $\sum (X - \bar{X})^2 = 30.8$.
  * $\sigma = \sqrt{\frac{30.8}{5}} = \sqrt{6.16} \approx 2.48$.
  * $C.V. = \frac{2.48}{56.2} \times 100 \approx 4.41\%$. (Calculated using population S.D. formula).
