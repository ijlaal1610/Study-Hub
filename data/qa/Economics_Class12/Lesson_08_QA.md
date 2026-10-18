# Lesson 08: Measures of Central Tendency — Q&A Bank

This Q&A Bank covers measures of central tendency, including the arithmetic mean (simple, weighted, and combined), median, quartiles, and mode, using various computational methods (Direct, Assumed Mean, and Step Deviation).

---

## I. Multiple Choice Questions (MCQs)

### Q1. Which of the following is classified as a positional average (measure of location) rather than a mathematical average?
A) Simple Arithmetic Mean  
B) Combined Arithmetic Mean  
C) Median  
D) Weighted Arithmetic Mean  

**Answer:** C  
**Explanation:** The arithmetic mean (simple, weighted, combined) is a mathematical average because its calculation involves all values in the dataset. The median, quartiles, and mode are positional averages (measures of location) because they are determined by their position or frequency concentration in an ordered series.

---

### Q2. The algebraic sum of deviations of all observations from their actual arithmetic mean is:
A) Always positive  
B) Always zero  
C) Always negative  
D) Equal to the number of observations  

**Answer:** B  
**Explanation:** A fundamental property of the arithmetic mean is that the sum of deviations of items from the mean is always zero, i.e., $\Sigma(X - \bar{X}) = 0$. The positive deviations cancel out the negative deviations exactly.

---

### Q3. Which measure of central tendency is most severely affected by the presence of extreme values (outliers) in a dataset?
A) Median  
B) Mode  
C) First Quartile ($Q_1$)  
D) Arithmetic Mean  

**Answer:** D  
**Explanation:** The arithmetic mean is calculated by summing all observations and dividing by the count. Thus, a single extremely high or low value will pull the mean toward it, making it unrepresentative. The median and mode are determined by position and frequency and are unaffected by extreme values.

---

### Q4. If a continuous frequency distribution has two class intervals with the same maximum frequency, the distribution is called:
A) Unimodal  
B) Bimodal  
C) Symmetrical  
D) Normal  

**Answer:** B  
**Explanation:** When there are two values or class intervals that have the highest frequency, the distribution has two modes and is referred to as a bimodal distribution. If it has more than two, it is multi-modal.

---

### Q5. What is the position of the median in an ordered individual series of $N$ observations?
A) $\frac{N}{2}$-th item  
B) $\frac{N+1}{4}$-th item  
C) $\frac{N+1}{2}$-th item  
D) $\frac{3(N+1)}{4}$-th item  

**Answer:** C  
**Explanation:** For individual and discrete series, the position of the median is given by the size of the $\frac{N+1}{2}$-th item of the series arranged in ascending or descending order. For continuous series, the position of the median class is identified using the $\frac{N}{2}$-th item.

---

## II. Short Answer Questions

### Q6. Define the term "Central Tendency" and state its two primary objectives.
**Answer:**  
**Central Tendency** refers to a single representative value that summarizes an entire distribution of data by identifying the central or typical value around which most data points cluster.  
The two primary objectives of measuring central tendency are:
1.  **Condensation:** To reduce a large, complex mass of data into a single summary value that is easy to understand.
2.  **Comparison:** To enable comparison between two or more different datasets (e.g., comparing the average marks of two sections of a class).

---

### Q7. Explain the concept of Weighted Arithmetic Mean. Write its formula.
**Answer:**  
In simple arithmetic mean, it is assumed that all items are of equal importance. However, in many practical situations, some items are more important than others (e.g., in calculating cost of living, expenditure on food is more important than on entertainment).  
The **Weighted Arithmetic Mean** is calculated by assigning a numerical "weight" ($w$) to each item ($X$) reflecting its relative importance.  
**Formula:**  
$$\bar{X}_w = \frac{\Sigma wX}{\Sigma w}$$  
Where $\bar{X}_w$ is the weighted mean, $X$ represents the values of the variables, and $w$ represents the weights assigned to each variable.

---

### Q8. What is the Assumed Mean Method (Shortcut Method)? Write its formula for an individual series.
**Answer:**  
The **Assumed Mean Method** is a calculation shortcut used when the number of observations is large or the values are in fractions. Instead of calculating the actual mean directly, we assume an arbitrary value near the middle of the range as the mean ($A$). We then calculate deviations ($d = X - A$) from this assumed value, sum them, and adjust the assumed mean.  
**Formula for Individual Series:**  
$$\bar{X} = A + \frac{\Sigma d}{N}$$  
Where $\bar{X}$ is the actual mean, $A$ is the assumed mean, $d = X - A$ is the deviation of each value from the assumed mean, and $N$ is the number of observations.

---

### Q9. Define Quartiles. How do they divide a dataset, and what do $Q_1$, $Q_2$, and $Q_3$ represent?
**Answer:**  
**Quartiles** are positional values that divide a sorted distribution into four equal parts. There are three quartiles:
1.  **First Quartile ($Q_1$ or Lower Quartile):** Covers the first $25\%$ of the data. $25\%$ of observations have values less than $Q_1$, and $75\%$ have values greater than $Q_1$.
2.  **Second Quartile ($Q_2$):** Covers $50\%$ of the data. It is the middle value and is exactly equal to the **Median**.
3.  **Third Quartile ($Q_3$ or Upper Quartile):** Covers $75\%$ of the data. $75\%$ of observations have values less than $Q_3$, and $25\%$ have values greater than $Q_3$.

---

### Q10. Write the mathematical formula for the Combined Mean of three component series.
**Answer:**  
If we have three series with $N_1$, $N_2$, and $N_3$ observations and their respective arithmetic means are $\bar{X}_1$, $\bar{X}_2$, and $\bar{X}_3$, the combined mean (denoted as $\bar{X}_{123}$) of the combined group is:  
$$\bar{X}_{123} = \frac{N_1\bar{X}_1 + N_2\bar{X}_2 + N_3\bar{X}_3}{N_1 + N_2 + N_3}$$  
Where $\bar{X}_{123}$ is the combined mean, and $N_1 + N_2 + N_3$ is the total number of observations.

---

## III. Long Answer Questions

### Q11. Explain the methods of calculating Arithmetic Mean for a continuous frequency distribution under: (a) Direct Method, (b) Assumed Mean Method, and (c) Step Deviation Method. Give formulas for each.
**Answer:**  
To calculate the arithmetic mean of a continuous frequency distribution, we first find the mid-points ($m$) of each class interval. Let $f$ be the corresponding frequency of each class.

**(a) Direct Method:**  
This is the simplest method where the mid-points are multiplied by their respective frequencies, and the sum is divided by the total frequency.  
*   **Formula:**  
    $$\bar{X} = \frac{\Sigma fm}{\Sigma f}$$  
    Where $m$ is the class midpoint, and $f$ is the frequency.

**(b) Assumed Mean Method (Shortcut Method):**  
Used to simplify calculations by taking deviations of the mid-points from an assumed mean $A$ ($d = m - A$).  
*   **Formula:**  
    $$\bar{X} = A + \frac{\Sigma fd}{\Sigma f}$$  
    Where $d = m - A$, and $A$ is the assumed mean.

**(c) Step Deviation Method:**  
Used when class intervals are equal. The deviations ($d = m - A$) are divided by a common class interval size ($c$) to yield step deviations ($d' = \frac{m - A}{c}$). This reduces calculation size.  
*   **Formula:**  
    $$\bar{X} = A + \left(\frac{\Sigma fd'}{\Sigma f} \times c\right)$$  
    Where $d' = \frac{m - A}{c}$, and $c$ is the width of the class intervals.

---

### Q12. Outline the step-by-step procedure for calculating the Median of a continuous frequency distribution. Define all terms in the formula.
**Answer:**  
To compute the median of a continuous series, follow these steps:
1.  **Calculate Cumulative Frequencies ($cf$):** Construct a column of cumulative frequencies by adding frequencies successively.
2.  **Find the Median Class:** Compute $\frac{N}{2}$ (where $N = \Sigma f$). Locate the class interval whose cumulative frequency just exceeds or contains $\frac{N}{2}$. This class is the **Median Class**.
3.  **Apply the Interpolation Formula:**  
    $$\text{Median} = l_1 + \left( \frac{\frac{N}{2} - cf}{f} \times i \right)$$  
    Where:
    *   $l_1$ = Lower limit of the median class.
    *   $N$ = Total frequency ($\Sigma f$).
    *   $cf$ = Cumulative frequency of the class *preceding* the median class.
    *   $f$ = Frequency of the median class.
    *   $i$ = Class interval width (magnitude of the median class, $l_2 - l_1$).

---

### Q13. Detail how the Mode is calculated in a continuous series. Explain the formula and the role of grouping and analysis tables.
**Answer:**  
In a continuous series, the **Mode** is the value that falls within the class interval with the highest concentration of frequency.

**Step 1: Determine the Modal Class**
*   **By Inspection:** If the frequency distribution is regular, the class with the highest frequency is the modal class.
*   **By Grouping & Analysis Tables:** If the distribution is irregular, or the highest frequencies are very close or located at the ends, simple inspection fails. We must prepare a **Grouping Table** (6 columns summing frequencies in twos and threes) and an **Analysis Table** (identifying the class that occurs most frequently as the maximum across columns).

**Step 2: Apply the Mode Formula**  
Once the modal class is identified, the exact value of the mode ($M_0$) is calculated using:  
$$M_0 = l_1 + \left( \frac{f_1 - f_0}{2f_1 - f_0 - f_2} \times i \right)$$  
Where:
*   $l_1$ = Lower limit of the modal class.
*   $f_1$ = Frequency of the modal class.
*   $f_0$ = Frequency of the class *preceding* the modal class.
*   $f_2$ = Frequency of the class *succeeding* the modal class.
*   $i$ = Class interval width of the modal class.

*(Note: The series must be exclusive with equal class intervals. If inclusive, convert to exclusive first.)*

---

### Q14. Compare and contrast Mean, Median, and Mode. Discuss their suitability under different economic scenarios.
**Answer:**  

| Feature | Arithmetic Mean | Median | Mode |
| :--- | :--- | :--- | :--- |
| **Basis** | Mathematical average based on all items. | Positional average based on middle item. | Positional average based on highest frequency. |
| **Sensitivity to Outliers** | Highly sensitive. | Completely unaffected. | Completely unaffected. |
| **Open-Ended Classes** | Cannot be calculated unless open ends are estimated. | Can be calculated easily. | Can be calculated easily. |
| **Algebraic Treatment** | Capable of further algebraic analysis (e.g., combined mean). | Not capable of further algebraic analysis. | Not capable of further algebraic treatment. |

**Suitability in Economic Scenarios:**
*   **Arithmetic Mean:** Best suited for calculating macroeconomic variables like national income, average wages, or per capita GDP where every single citizen's income must contribute to the calculation.
*   **Median:** Ideal for representing typical socioeconomic conditions like median household wealth, poverty levels, or typical household expenditure because it is not distorted by extreme multi-millionaires or bankruptcies.
*   **Mode:** Preferred in business and marketing to find the most popular product size (e.g., modal shoe size, most demanded shirt size, or most common price point in a retail sector).

---

## IV. Numerical and Graphical Questions

### Q15. Calculate the Arithmetic Mean from the following frequency distribution of marks using: (i) Direct Method, (ii) Assumed Mean Method (A = 25), and (iii) Step Deviation Method (c = 10).

| Marks | Number of Students ($f$) |
| :--- | :---: |
| 0–10 | 5 |
| 10–20 | 10 |
| 20–30 | 15 |
| 30–40 | 10 |
| 40–50 | 10 |

**Solution:**  
First, calculate the mid-points ($m$) for each class:
*   0-10: $m = 5$
*   10-20: $m = 15$
*   20-30: $m = 25$
*   30-40: $m = 35$
*   40-50: $m = 45$

Let $A = 25$ and $c = 10$.

| Marks | Mid-point ($m$) | Frequency ($f$) | $fm$ | $d = m - 25$ | $fd$ | $d' = \frac{m-25}{10}$ | $fd'$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **0–10** | 5 | 5 | 25 | -20 | -100 | -2 | -10 |
| **10–20** | 15 | 10 | 150 | -10 | -100 | -1 | -10 |
| **20–30** | 25 | 15 | 375 | 0 | 0 | 0 | 0 |
| **30–40** | 35 | 10 | 350 | 10 | 100 | 1 | 10 |
| **40–50** | 45 | 10 | 450 | 20 | 200 | 2 | 20 |
| **Total** | | **$\Sigma f = 50$** | **$\Sigma fm = 1350$** | | **$\Sigma fd = 100$** | | **$\Sigma fd' = 10$** |

**Calculations:**
1.  **Direct Method:**  
    $$\bar{X} = \frac{\Sigma fm}{\Sigma f} = \frac{1350}{50} = 27 \text{ marks}$$
2.  **Assumed Mean Method:**  
    $$\bar{X} = A + \frac{\Sigma fd}{\Sigma f} = 25 + \frac{100}{50} = 25 + 2 = 27 \text{ marks}$$
3.  **Step Deviation Method:**  
    $$\bar{X} = A + \left(\frac{\Sigma fd'}{\Sigma f} \times c\right) = 25 + \left(\frac{10}{50} \times 10\right) = 25 + 2 = 27 \text{ marks}$$

All three methods yield the identical mean of **27 marks**.

---

### Q16. Find the Median and the lower and upper quartiles ($Q_1$ and $Q_3$) from the following data:

| Class Interval | Frequency ($f$) |
| :--- | :---: |
| 10–20 | 4 |
| 20–30 | 12 |
| 30–40 | 20 |
| 40–50 | 10 |
| 50–60 | 4 |

**Solution:**  
First, prepare the cumulative frequency ($cf$) table:

| Class Interval | Frequency ($f$) | Cumulative Frequency ($cf$) |
| :--- | :---: | :---: |
| **10–20** | 4 | 4 |
| **20–30** | 12 | 16 |
| **30–40** | 20 | 36 |
| **40–50** | 10 | 46 |
| **50–60** | 4 | 50 |
| **Total** | **$N = 50$** | |

**1. Calculation of Median:**
*   Position = $\frac{N}{2} = \frac{50}{2} = 25$-th item.
*   The cumulative frequency just exceeding $25$ is $36$. Therefore, the **Median Class** is **30–40**.
*   Here, $l_1 = 30$, $cf = 16$ (preceding $cf$), $f = 20$, $i = 10$.
*   Applying the Median formula:
    $$\text{Median} = 30 + \left( \frac{25 - 16}{20} \times 10 \right) = 30 + \left( \frac{9}{20} \times 10 \right) = 30 + 4.5 = 34.5$$

**2. Calculation of First Quartile ($Q_1$):**
*   Position = $\frac{N}{4} = \frac{50}{4} = 12.5$-th item.
*   The cumulative frequency containing $12.5$ is $16$. Therefore, the **$Q_1$ Class** is **20–30**.
*   Here, $l_1 = 20$, $cf = 4$, $f = 12$, $i = 10$.
*   Applying the $Q_1$ formula:
    $$Q_1 = 20 + \left( \frac{12.5 - 4}{12} \times 10 \right) = 20 + \left( \frac{8.5}{12} \times 10 \right) = 20 + 7.08 = 27.08$$

**3. Calculation of Third Quartile ($Q_3$):**
*   Position = $\frac{3N}{4} = \frac{3 \times 50}{4} = 37.5$-th item.
*   The cumulative frequency containing $37.5$ is $46$. Therefore, the **$Q_3$ Class** is **40–50**.
*   Here, $l_1 = 40$, $cf = 36$, $f = 10$, $i = 10$.
*   Applying the $Q_3$ formula:
    $$Q_3 = 40 + \left( \frac{37.5 - 36}{10} \times 10 \right) = 40 + 1.5 = 41.5$$

**Summary Results:**  
*   $Q_1 = 27.08$  
*   $Median (Q_2) = 34.5$  
*   $Q_3 = 41.5$  

---

### Q17. From the following continuous frequency distribution, calculate the Mode:

| Age (in Years) | Number of Persons ($f$) |
| :--- | :---: |
| 20–25 | 50 |
| 25–30 | 70 |
| 30–35 | 80 |
| 35–40 | 150 |
| 40–45 | 180 |
| 45–50 | 120 |
| 50–55 | 70 |

**Solution:**  
By inspection, the class with the maximum frequency is **40–45** with a frequency of $180$.
Therefore, the **Modal Class** is **40–45**.
Here:
*   Lower limit ($l_1$) = 40
*   Frequency of modal class ($f_1$) = 180
*   Frequency of preceding class ($f_0$) = 150
*   Frequency of succeeding class ($f_2$) = 120
*   Class interval size ($i$) = 5

Applying the Mode formula:
$$M_0 = l_1 + \left( \frac{f_1 - f_0}{2f_1 - f_0 - f_2} \times i \right)$$
$$M_0 = 40 + \left( \frac{180 - 150}{2(180) - 150 - 120} \times 5 \right)$$
$$M_0 = 40 + \left( \frac{30}{360 - 270} \times 5 \right)$$
$$M_0 = 40 + \left( \frac{30}{90} \times 5 \right) = 40 + 1.67 = 41.67 \text{ years}$$

The mode of the distribution is **41.67 years**.

---

## V. Higher-Order Thinking Skills (HOTS) Questions

### Q18. "A firm has an average wage of Rs. 15,000 for its 10 employees. On checking, we find 9 employees earn Rs. 5,000 each, and the manager earns Rs. 1,05,000. Is the average wage a representative measure of central tendency here? Suggest an alternative average."
**Answer:**  
No, the arithmetic mean is highly unrepresentative in this scenario.
*   **Critique:** The calculated mean of Rs. 15,000 suggests a decent standard of wage for the workers. However, $90\%$ of the employees (9 out of 10) actually earn just Rs. 5,000, which is far below the average. The mean is heavily distorted by the manager's single extreme salary of Rs. 1,05,000. In economics, using the mean to represent typical income in situations of high wealth inequality is a severe methodological mistake because it masks poverty.
*   **Alternative:** The **Median** is the ideal average here. If we arrange the salaries: `5000, 5000, 5000, 5000, 5000, 5000, 5000, 5000, 5000, 105000`, the median is the average of the 5th and 6th values, which is **Rs. 5,000**. This reflects the true central value of the distribution for a typical worker.

---

### Q19. In a skewed distribution, the Mean is 30, and the Median is 28. (i) Identify the nature of the skewness (positive or negative). (ii) Estimate the value of the Mode using the empirical relationship.
**Answer:**  
**(i) Nature of Skewness:**  
Since $\text{Mean} > \text{Median}$ ($30 > 28$), the distribution is **positively skewed**. In a positively skewed distribution, the tail of the curve is pulled to the right by high extreme values, resulting in:  
$$\text{Mean} > \text{Median} > \text{Mode}$$

**(ii) Calculation of Mode using Empirical Formula:**  
The empirical relationship between Mean, Median, and Mode is:  
$$\text{Mode} = 3 \times \text{Median} - 2 \times \text{Mean}$$  
Given:
*   $\text{Mean} = 30$
*   $\text{Median} = 28$

Substituting values:  
$$\text{Mode} = 3(28) - 2(30)$$  
$$\text{Mode} = 84 - 60 = 24$$  

The estimated Mode is **24**.

---

### Q20. A researcher wants to study the distribution of marks of 500 students in an examination where the question paper was extremely difficult, resulting in many students scoring zero or low marks, and only 3 students scoring above $80\%$. (a) How will the values of Mean, Median, and Mode be positioned? (b) Which measure will give the best indicator of the 'typical' student performance?
**Answer:**  
**(a) Positioning of Averages:**  
Because the paper was extremely difficult, a vast majority of students scored low marks. This results in a curve peaked heavily at the left (low marks) with a long tail stretching to the right (representing the few high-scoring students).
*   This is a **positively skewed distribution**.
*   The **Mode** will be lowest (representing the most common low score, e.g., $10$ marks).
*   The **Arithmetic Mean** will be pulled highest toward the right tail by the few high-scoring students (e.g., $25$ marks).
*   The **Median** will lie in the middle (e.g., $18$ marks).
*   Positioning: $\text{Mode} < \text{Median} < \text{Mean}$.

**(b) Best Indicator:**  
The **Median** is the best indicator of typical student performance. The mean is distorted upwards by the small group of high-achievers, and the mode merely points to the single most common score (which might be extremely low). The median divides the class into two equal halves, indicating that half of the class performed worse than this score and half performed better.

## 📚 Part 2: Additional Exam Practice Questions & Answers
### Q16. State two properties of the Arithmetic Mean.
**Answer:**
1. The sum of deviations of observations from their arithmetic mean is always zero: $\sum(X - ar{X}) = 0$.
2. The sum of squared deviations of observations from their mean is minimum: $\sum(X - ar{X})^2$ is minimum.

### Q17. Explain how to locate the median graphically.
**Answer:** Draw the 'less-than' and 'more-than' ogives on the same graph. The point where they intersect corresponds to the Median value on the X-axis.

### Q18. When is mode preferred over mean and median?
**Answer:** Mode is preferred when we want to find the most common or popular size/item (e.g., shoe size, ready-made garments, or consumer preference), as it represents the highest frequency density.
