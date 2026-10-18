# Lesson 10: Correlation Analysis
**Module 4: Statistical Tools**

---

## 1. Introduction
In previous lessons, we focused on summarizing and analyzing a single variable. However, economic analyses often require studying the association between two or more variables. For instance, we may want to investigate the relationship between rainfall and crop yield, advertising expenditure and sales, or price and quantity demanded. If a change in one variable is accompanied by a change in another variable in a systematic direction, the variables are said to be **correlated**. This lesson explores the types, degrees, properties, and methods of measuring correlation.

---

## 2. Core Concepts & Explanations

### A. Correlation vs. Causation
Correlation measures the strength and direction of linear association between two variables, but it does **not** imply causation (cause-and-effect). 
* **Causation** means that a change in variable $X$ directly causes a change in variable $Y$.
* **Spurious Correlation:** Sometimes, two variables show a high correlation purely by coincidence or due to the influence of a common third variable. 
  * *Example 1:* A positive correlation between ice cream sales and drowning incidents. Ice cream does not cause drowning; both increase during the summer season (third variable: temperature).
  * *Example 2:* Shoe size and reading ability in children are positively correlated because older children have larger feet and can read better (third variable: age).

---

### B. Types of Correlation
1. **Positive vs. Negative Correlation:**
   * **Positive Correlation:** Variables move in the **same direction** (as $X$ increases, $Y$ increases; as $X$ decreases, $Y$ decreases). Examples: Income and Expenditure, Price and Supply.
   * **Negative Correlation:** Variables move in the **opposite direction** (as $X$ increases, $Y$ decreases; as $X$ decreases, $Y$ increases). Examples: Price and Demand, Altitude and Temperature.
2. **Linear vs. Non-linear (Curvilinear) Correlation:**
   * **Linear Correlation:** The ratio of change between variables is constant, forming a straight line when plotted on a graph ($y = a + bx$).
   * **Non-linear Correlation:** The rate of change fluctuates, resulting in a curved line when plotted on a graph ($y = a + bx + cx^2$).

---

### C. Degrees of Correlation
The correlation coefficient ($r$) measures the degree of association and lies within the limits $\pm 1$ (i.e., $-1 \le r \le +1$).

| Degree of Correlation | Positive | Negative |
| :--- | :---: | :---: |
| **Perfect** (Exact same proportion) | $+1$ | $-1$ |
| **High** | $+0.75$ to $+1.00$ | $-0.75$ to $-1.00$ |
| **Moderate** | $+0.25$ to $+0.75$ | $-0.25$ to $-0.75$ |
| **Low** | $0$ to $+0.25$ | $0$ to $-0.25$ |
| **Absence of Correlation** | $0$ | $0$ |

---

### D. Properties of the Correlation Coefficient ($r$)
1. **Boundaries:** It is always between $-1$ and $+1$.
2. **Dimensionless:** It is a pure number, independent of the units of measurement.
3. **Independent of Change of Origin:** Adding/subtracting constants to the variables does not change the value of $r$.
4. **Independent of Change of Scale:** Multiplying/dividing the variables by constants does not change the value of $r$.

---

### E. Methods of Measuring Correlation
1. **Scatter Plot (Scatter Diagram):** A graphical representation where paired observations are plotted as dots. It provides a visual idea of the relationship but does not give a precise numerical value.
2. **Karl Pearson’s Coefficient of Correlation ($r$):** A mathematical method that calculates the linear relationship.
   * *Actual Mean Method:*
     $$r = \frac{\sum xy}{\sqrt{\sum x^2 \sum y^2}} \quad (\text{where } x = X - \bar{X}, y = Y - \bar{Y})$$
   * *Assumed Mean Method:*
     $$r = \frac{N\sum dxdy - (\sum dx)(\sum dy)}{\sqrt{[N\sum dx^2 - (\sum dx)^2][N\sum dy^2 - (\sum dy)^2]}}$$
3. **Spearman’s Rank Correlation Coefficient ($R$):** Used when variables are qualitative (e.g., intelligence, beauty, honesty) or when actual values are not known. Ranks are assigned to items.
   * *When ranks are not tied:*
     $$R = 1 - \frac{6\sum D^2}{N(N^2 - 1)} \quad (\text{where } D = \text{Rank}_x - \text{Rank}_y)$$
   * *When ranks are tied:* If a rank is shared by $m$ items, we add the correction factor $\frac{m^3-m}{12}$ to $\sum D^2$ for each tie.
     $$R = 1 - \frac{6 \left[ \sum D^2 + \sum \frac{m^3 - m}{12} \right]}{N(N^2 - 1)}$$

---

## 3. Definitions
* **Correlation:** A statistical measure representing the association or co-variation between two variables.
* **Causation:** A relationship where one event or variable directly produces the occurrence of another.
* **Spurious Correlation:** A correlation between two variables that is statistically visible but logically invalid or caused by a hidden third variable.
* **Covariance:** A measure of how much two variables change together.
* **Karl Pearson Coefficient ($r$):** A mathematical index of the strength and direction of the linear relationship between two variables.
* **Spearman Rank Correlation ($R$):** A measure of correlation calculated using the ranks of observations rather than their actual values.
* **Tied Ranks:** A situation where two or more observations share the same value, requiring them to be assigned an average rank.

---

## 4. Formulas & Mathematical Relations

### A. Karl Pearson Coefficient of Correlation ($r$)
* **Using Covariance:**
  $$r = \frac{\text{cov}(X, Y)}{\sigma_x \sigma_y}$$
  $$\text{cov}(X, Y) = \frac{\sum (X - \bar{X})(Y - \bar{Y})}{N} = \frac{\sum xy}{N}$$

### B. Spearman Rank Correlation Coefficient ($R$)
* **Adjusted Formula for Ties:**
  $$R = 1 - \frac{6\left[ \sum D^2 + \frac{m_1^3 - m_1}{12} + \frac{m_2^3 - m_2}{12} + \dots \right]}{N(N^2 - 1)}$$

---

## 5. Key Differences & Comparisons

| Feature | Karl Pearson Coefficient ($r$) | Spearman Rank Coefficient ($R$) |
| :--- | :--- | :--- |
| **Data Nature** | Requires quantitative numerical data. | Can handle qualitative data (ranks, attributes). |
| **Sensitivity** | Highly sensitive to outliers. | Robust and less affected by extreme outliers. |
| **Relationship** | Measures only **linear** relationships. | Measures **monotonic** relationships. |
| **Complexity** | Involves complex calculations (means, squares).| Simpler calculation based on rank differences. |

---

## 6. Summary of Graphs & Diagrams
* **Scatter Diagrams:**
  * **Perfect Positive ($r = +1$):** Points lie on a straight line rising from bottom-left to top-right.
  * **Perfect Negative ($r = -1$):** Points lie on a straight line falling from top-left to bottom-right.
  * **High Positive ($r \approx +0.8$):** Points are clustered in a narrow band rising upwards.
  * **Low Positive ($r \approx +0.2$):** Points are scattered widely over a broad rising band.
  * **Zero Correlation ($r = 0$):** Points are scattered randomly on the graph with no discernible pattern.

---

## 7. Important Questions & Answers

### Intext Questions 10.2
**Q1. What sort of correlation would be expected between a company’s expenditure on health and safety and the number of work-related accidents?**
* **Answer:** (b) negative. (Higher safety expenditure reduces accidents).

**Q2. When "r" is negative, as one variable increases in value...**
* **Answer:** (c) the other variable decreases in value.

---

### Intext Questions 10.3
**Q1. The coefficient of correlation ranges between:**
* **Answer:** (b) $-1$ and $+1$.

**Q2. If two variables are absolutely independent of each other, the correlation between them must be:**
* **Answer:** (b) 0.

**Q3. The coefficient of correlation:**
* **Answer:** (b) cannot be larger than 1.

**Q4. If height is independent of average yearly income, what is the predicted correlation between these two variables?**
* **Answer:** (c) 0.

**Q5. A student produces a correlation of $+1.3$. This is:**
* **Answer:** (c) an impossible correlation. (r cannot exceed 1.0).

**Q6. If A scored the top mark in the apprentices' test on computing and the correlation between that test and the test on English language was $+1.0$, what position did A get in the English test?**
* **Answer:** (c) top. (Perfect positive correlation means ranks are identical).

**Q7. Which correlation is the strongest: $+0.65$ or $-0.70$?**
* **Answer:** (a) $-0.70$. (The negative sign indicates direction; $|-0.70| = 0.70$ which is greater than $0.65$ in strength).

---

### Intext Questions 10.5
**Q1. Positive values of covariance indicate:**
* **Answer:** (d) positive relation between two variables.

---

### Terminal Exercises
**Q2. Calculate and analyze the correlation coefficient between the number of study hours and the number of sleeping hours of different students from the following data:**
* **Data:** Study hours ($X$): 2, 4, 6, 8, 10 | Sleeping hours ($Y$): 10, 9, 8, 7, 6.
* **Answer:** $r = -1$. (Perfect Negative Correlation).
* *Calculation:*
  * Mean $\bar{X} = \frac{2+4+6+8+10}{5} = 6$. Mean $\bar{Y} = \frac{10+9+8+7+6}{5} = 8$.
  * $x = (X - \bar{X})$: $-4, -2, 0, 2, 4$. $y = (Y - \bar{Y})$: $2, 1, 0, -1, -2$.
  * $x^2$: $16, 4, 0, 4, 16 \implies \sum x^2 = 40$.
  * $y^2$: $4, 1, 0, 1, 4 \implies \sum y^2 = 10$.
  * $xy$: $-8, -2, 0, -2, -8 \implies \sum xy = -20$.
  * $r = \frac{\sum xy}{\sqrt{\sum x^2 \sum y^2}} = \frac{-20}{\sqrt{40 \times 10}} = \frac{-20}{\sqrt{400}} = \frac{-20}{20} = -1$.
  * *Interpretation:* There is a perfect negative linear relationship. Every hour increase in study reduces sleep by exactly 30 minutes.

**Q3. If covariance between $X$ and $Y$ is 12.3 and the variances of $X$ and $Y$ are 16.4 and 13.8 respectively. Find the coefficient of correlation.**
* **Answer:** $r = 0.82$.
* *Calculation:* $\text{cov}(X, Y) = 12.3$. $\sigma_x^2 = 16.4 \implies \sigma_x = \sqrt{16.4} \approx 4.05$. $\sigma_y^2 = 13.8 \implies \sigma_y = \sqrt{13.8} \approx 3.71$.
  * $r = \frac{\text{cov}(X, Y)}{\sigma_x \sigma_y} = \frac{12.3}{4.05 \times 3.71} = \frac{12.3}{15.0255} \approx 0.82$.

**Q8. The value of Spearman’s rank correlation coefficient for a certain number of pairs of observations was found to be $2/3$. The sum of the squares of difference between the corresponding ranks was 55. Find the number of pairs.**
* **Answer:** $N = 10$.
* *Calculation:* $R = \frac{2}{3}$, $\sum D^2 = 55$.
  * $R = 1 - \frac{6\sum D^2}{N(N^2-1)} \implies \frac{2}{3} = 1 - \frac{6 \times 55}{N(N^2-1)} \implies \frac{330}{N(N^2-1)} = 1 - \frac{2}{3} = \frac{1}{3}$.
  * $N(N^2-1) = 330 \times 3 = 990$.
  * We look for consecutive integer factors. $10 \times (10^2 - 1) = 10 \times 99 = 990$.
  * Therefore, $N = 10$.