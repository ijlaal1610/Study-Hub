# Lesson 10: Correlation Analysis — Q&A Bank

This Q&A Bank covers correlation analysis, including types of correlation (positive, negative, linear, non-linear), correlation vs. causation, scatter diagrams, Karl Pearson's coefficient of correlation, Spearman's rank correlation, and covariance.

---

## I. Multiple Choice Questions (MCQs)

### Q1. The value of Karl Pearson's coefficient of correlation ($r$) is mathematically bounded between:
A) $0$ and $+1$  
B) $-1$ and $0$  
C) $-1$ and $+1$ (inclusive)  
D) $-\infty$ and $+\infty$  

**Answer:** C  
**Explanation:** The correlation coefficient $r$ always lies between $-1$ and $+1$. A value of $+1$ indicates perfect positive linear correlation, $-1$ indicates perfect negative linear correlation, and $0$ indicates the absence of linear correlation.

---

### Q2. Just because two variables show a high degree of correlation, it does not imply that one is the cause of the other. This concept is summarized as:
A) Correlation equals causation  
B) Correlation measures co-variation, not causation  
C) Spurious correlation is impossible  
D) Regression is the same as correlation  

**Answer:** B  
**Explanation:** Correlation measures the strength of the linear association (co-variation) between two variables. It does not establish a cause-and-effect relationship (causation). The relationship could be accidental or driven by a third variable.

---

### Q3. If the points on a scatter diagram are spread widely without any specific upward or downward pattern, the correlation coefficient $r$ is close to:
A) $+1$  
B) $-1$  
C) $+0.5$  
D) $0$  

**Answer:** D  
**Explanation:** When the points on a scatter plot are scattered randomly all over the graph without any visible trend or pattern, it indicates that there is no linear relationship between the variables, and thus $r \approx 0$.

---

### Q4. Karl Pearson's correlation coefficient is independent of:
A) Change of origin only  
B) Change of scale only  
C) Both change of origin and change of scale  
D) Neither change of origin nor change of scale  

**Answer:** C  
**Explanation:** A major property of Karl Pearson's coefficient of correlation $r$ is that it is a pure number and is independent of both the change of origin (adding/subtracting a constant) and change of scale (multiplying/dividing by a constant).

---

### Q5. Spearman's rank correlation coefficient is most useful when variables:
A) Can be measured with extreme numeric precision  
B) Are qualitative or can only be ranked (like honesty, beauty, or intelligence)  
C) Always have a non-linear exponential relationship  
D) Are completely independent of each other  

**Answer:** B  
**Explanation:** Spearman's Rank Correlation Coefficient ($R$) is based on the ranks of items rather than their actual values. It is ideal for qualitative variables (attributes) that cannot be measured quantitatively but can be ranked (e.g., character, beauty, intelligence).

---

## II. Short Answer Questions

### Q6. Define "Correlation" and distinguish between Positive and Negative correlation with examples.
**Answer:**  
**Correlation** is a statistical measure that indicates the association or relationship between two variables. If a change in one variable is accompanied by a change in the other, they are said to be correlated.
*   **Positive Correlation:** The two variables change in the same direction. As one increases, the other increases; as one decreases, the other decreases. Example: Expenditure on advertising and sales volume; height and age in children.
*   **Negative Correlation:** The two variables change in opposite directions. As one increases, the other decreases. Example: Price of a product and its demand; age of a car and its market value.

---

### Q7. Explain the difference between linear and non-linear correlation.
**Answer:**  
*   **Linear Correlation:** The ratio of change between the two variables remains constant. If plotted on a graph, the relationship forms a straight line. Example: For every $10\%$ increase in income, saving increases by exactly $2\%$.
*   **Non-Linear (Curvilinear) Correlation:** The ratio of change between the variables varies. Plotting the data yields a curve rather than a straight line. Example: Doubling fertilizer application might increase crop yield at first, but eventually yields level off or decline.

---

### Q8. What is a Scatter Diagram? Mention its main advantage and limitation.
**Answer:**  
A **Scatter Diagram** is a graphical representation of bi-variate data where values of one variable are plotted on the X-axis and the other on the Y-axis. Each pair of values is represented by a dot.
*   **Advantage:** It gives an instant visual idea of the direction (positive or negative) and degree (strong or weak) of correlation without requiring complex mathematical calculations.
*   **Limitation:** It is not a mathematical method and does not provide a precise numerical value of the correlation coefficient.

---

### Q9. Define "Covariance" between two variables. How does it relate to the correlation coefficient?
**Answer:**  
**Covariance** measures the direction of the linear relationship between two variables. It is the average of the product of deviations of the variables from their respective means.
*   **Formula:**  
    $$cov(X, Y) = \frac{\Sigma(X - \bar{X})(Y - \bar{Y})}{N}$$
*   **Relation to $r$:** The correlation coefficient is the covariance standardized by dividing it by the product of the standard deviations of the two variables:  
    $$r = \frac{cov(X, Y)}{\sigma_X \cdot \sigma_Y}$$

---

### Q10. Write Spearman's formula for Rank Correlation when there are no ties (no repeated ranks). Define all terms.
**Answer:**  
When there are no repeated ranks in the data, the formula is:  
$$R = 1 - \frac{6\Sigma D^2}{N(N^2 - 1)}$$  
Where:
*   $R$ = Spearman's Rank Correlation Coefficient.
*   $D$ = Difference between the ranks of the two variables for each observation ($R_1 - R_2$).
*   $\Sigma D^2$ = Sum of the squared rank differences.
*   $N$ = Number of pairs of observations.

---

## III. Long Answer Questions

### Q11. Critically analyze the statement: "Correlation does not imply Causation." Explain the concept of spurious correlation with three examples.
**Answer:**  
This statement is a cornerstone of statistical analysis. A high correlation coefficient ($r$) between $X$ and $Y$ indicates a strong mathematical relationship, but it **does not** prove that $X$ causes $Y$, or vice versa. The relationship could be purely accidental or driven by an unobserved third factor. This is called **spurious (nonsense) correlation**.

**Examples of Spurious Correlation:**
1.  **Ice Cream Sales and Drowning Incidents:** A strong positive correlation exists between monthly ice cream sales and beach drowning deaths. However, ice cream consumption does not cause drowning. The underlying third variable is the **summer season**; warm weather increases both ice cream consumption and swimming activity.
2.  **Shoe Size and Reading Ability in Children:** Elementary school children with larger shoe sizes have higher reading scores. Larger feet do not improve reading. The third variable is **age**; older children have larger feet and better reading skills.
3.  **Temple Goers and Burglaries:** A researcher found a high positive correlation between the number of temple goers and burglaries in towns. Temple going does not cause crime. The third variable is **population density**; larger cities have more temple goers and also experience more crimes.

---

### Q12. Explain Karl Pearson's method of calculating the coefficient of correlation. Write the formulas for: (a) Actual Mean Method, (b) Assumed Mean Method, and (c) Direct Method.
**Answer:**  
Karl Pearson's method provides a precise numerical measure of linear correlation.

**(a) Actual Mean Method:**  
Calculated using deviations from the actual arithmetic means ($x = X - \bar{X}$ and $y = Y - \bar{Y}$).  
*   **Formula:**  
    $$r = \frac{\Sigma xy}{\sqrt{\Sigma x^2 \cdot \Sigma y^2}} = \frac{\Sigma(X-\bar{X})(Y-\bar{Y})}{\sqrt{\Sigma(X-\bar{X})^2 \cdot \Sigma(Y-\bar{Y})^2}}$$

**(b) Assumed Mean Method:**  
Used to avoid fractional calculations. We take deviations $dx = X - A_X$ and $dy = Y - A_Y$ from assumed means $A_X$ and $A_Y$.  
*   **Formula:**  
    $$r = \frac{N\Sigma dx dy - (\Sigma dx)(\Sigma dy)}{\sqrt{[N\Sigma dx^2 - (\Sigma dx)^2][N\Sigma dy^2 - (\Sigma dy)^2]}}$$

**(c) Direct Method:**  
Computes correlation directly using raw values of $X$ and $Y$ without calculating deviations.  
*   **Formula:**  
    $$r = \frac{N\Sigma XY - (\Sigma X)(\Sigma Y)}{\sqrt{[N\Sigma X^2 - (\Sigma X)^2][N\Sigma Y^2 - (\Sigma Y)^2]}}$$

---

### Q13. Explain Spearman's Rank Correlation method. Describe how ranks are assigned and how the formula is adjusted when there is a tie (repeated ranks).
**Answer:**  
Spearman's Rank Correlation is used to measure the relationship between qualitative attributes or quantitative variables where ranking is preferred.

**Assigning Ranks:**
1.  Sort the values of variable $X$ in descending order. Assign Rank 1 to the highest value, Rank 2 to the second highest, and so on.
2.  Repeat the same ranking process separately for variable $Y$.
3.  Compute the difference $D = R_1 - R_2$ for each pair. Note that $\Sigma D$ must always equal 0.
4.  Square the differences to get $D^2$ and sum them to get $\Sigma D^2$.

**Adjustment for Tied Ranks (Repeated Values):**
If two or more items have the same value, they are tied. They are assigned the **average** of the ranks they would have otherwise occupied. E.g., if two items tie for the 4th and 5th positions, both receive a rank of $\frac{4+5}{2} = 4.5$.  
*   For each tie of length $m$, we must add a correction factor of $\frac{m^3 - m}{12}$ to $\Sigma D^2$.
*   **Adjusted Formula:**  
    $$R = 1 - \frac{6 \left[ \Sigma D^2 + \frac{m_1^3 - m_1}{12} + \frac{m_2^3 - m_2}{12} + \dots \right]}{N(N^2 - 1)}$$  
    Where $m_1, m_2, \dots$ represent the number of times a value is repeated in each tied group.

---

## IV. Numerical and Graphical Questions

### Q14. Calculate Karl Pearson's Coefficient of Correlation ($r$) using the Actual Mean Method for the following data on Advertising Expenditure ($X$) and Sales ($Y$):

| Advertising Cost ($X$) (in '000 Rs.) | Sales ($Y$) (in Lakh Rs.) |
| :--- | :---: |
| 10 | 12 |
| 12 | 18 |
| 14 | 20 |
| 16 | 22 |
| 18 | 28 |

**Solution:**  
**Step 1: Calculate Means:**  
*   $\Sigma X = 10 + 12 + 14 + 16 + 18 = 70 \implies \bar{X} = \frac{70}{5} = 14$  
*   $\Sigma Y = 12 + 18 + 20 + 22 + 28 = 100 \implies \bar{Y} = \frac{100}{5} = 20$  

**Step 2: Set up the calculation table:**

| $X$ | $Y$ | $x = X - 14$ | $y = Y - 20$ | $x^2$ | $y^2$ | $xy$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 10 | 12 | -4 | -8 | 16 | 64 | 32 |
| 12 | 18 | -2 | -2 | 4 | 4 | 4 |
| 14 | 20 | 0 | 0 | 0 | 0 | 0 |
| 16 | 22 | 2 | 2 | 4 | 4 | 4 |
| 18 | 28 | 4 | 8 | 16 | 64 | 32 |
| **70** | **100** | **0** | **0** | **$\Sigma x^2 = 40$** | **$\Sigma y^2 = 136$** | **$\Sigma xy = 72$** |

**Step 3: Calculate $r$:**  
$$r = \frac{\Sigma xy}{\sqrt{\Sigma x^2 \cdot \Sigma y^2}} = \frac{72}{\sqrt{40 \times 136}} = \frac{72}{\sqrt{5440}} = \frac{72}{73.756} \approx +0.976$$

**Interpretation:** There is a very strong, positive linear correlation ($r \approx +0.98$) between advertising expenditure and sales.

---

### Q15. Five students were ranked by two judges in a music competition. Find the Spearman's Rank Correlation Coefficient:

| Student | Rank by Judge I ($R_1$) | Rank by Judge II ($R_2$) |
| :--- | :---: | :---: |
| A | 1 | 5 |
| B | 2 | 4 |
| C | 3 | 3 |
| D | 4 | 1 |
| E | 5 | 2 |

**Solution:**  
Set up the differences table ($N = 5$):

| Student | $R_1$ | $R_2$ | $D = R_1 - R_2$ | $D^2$ |
| :---: | :---: | :---: | :---: | :---: |
| A | 1 | 5 | -4 | 16 |
| B | 2 | 4 | -2 | 4 |
| C | 3 | 3 | 0 | 0 |
| D | 4 | 1 | 3 | 9 |
| E | 5 | 2 | 3 | 9 |
| **Total** | | | **$\Sigma D = 0$** | **$\Sigma D^2 = 38$** |

Applying the formula:
$$R = 1 - \frac{6\Sigma D^2}{N(N^2 - 1)}$$
$$R = 1 - \frac{6 \times 38}{5(5^2 - 1)} = 1 - \frac{228}{5(24)} = 1 - \frac{228}{120} = 1 - 1.9 = -0.9$$

**Interpretation:** There is a very strong negative correlation ($R = -0.9$) between the rankings of the two judges, showing they have nearly opposite tastes.

---

### Q16. The Spearman's rank correlation coefficient for 10 pairs of observations was found to be $2/3$. The sum of the squares of differences between ranks was later calculated. Find the value of $\Sigma D^2$ for this study.
**Solution:**  
Given:
*   $R = \frac{2}{3}$
*   $N = 10$

Applying the Spearman formula:
$$R = 1 - \frac{6\Sigma D^2}{N(N^2-1)}$$
$$\frac{2}{3} = 1 - \frac{6\Sigma D^2}{10(10^2 - 1)}$$
$$\frac{6\Sigma D^2}{10(99)} = 1 - \frac{2}{3} = \frac{1}{3}$$
$$\frac{6\Sigma D^2}{990} = \frac{1}{3}$$
$$6\Sigma D^2 = \frac{990}{3} = 330$$
$$\Sigma D^2 = \frac{330}{6} = 55$$

The sum of the squared differences between ranks ($\Sigma D^2$) is **55**.

---

## V. Higher-Order Thinking Skills (HOTS) Questions

### Q17. A student calculates the correlation coefficient between price and supply of a product and gets a value of $r = +1.45$. How would you advise the student? What is the mathematical reason behind your advice?
**Answer:**  
The student should be advised that the calculation contains a **mathematical error**.
*   **Reasoning:** The coefficient of correlation ($r$) is mathematically bounded between $-1$ and $+1$ (inclusive), meaning $-1 \le r \le +1$. It is a standardized ratio (the ratio of covariance to the product of standard deviations). By Cauchy-Schwarz inequality, the absolute value of covariance of two variables can never exceed the product of their standard deviations. Thus, any value of $r$ outside the range $[-1, +1]$ (such as $+1.45$) is mathematically impossible and indicates a computational error.

---

### Q18. "If the correlation coefficient between inflation and unemployment is zero, it proves there is no relationship between them." Evaluate this statement.
**Answer:**  
This statement is **incorrect**.
*   **Reasoning:** A correlation coefficient ($r$) of zero only proves the **absence of a linear relationship** between the two variables. It does not rule out a non-linear or curvilinear relationship. For example, if we plot inflation and unemployment, the relationship might follow a curve (like the traditional short-run Phillips Curve). In such cases, because the curve goes up and then down, a linear correlation analysis might yield $r = 0$, but there is a clear non-linear relationship. Therefore, $r = 0$ should not be interpreted as absolute independence.

---

### Q19. In a competitive examination, there are three subjects. Ranks are awarded to candidates. Explain how Spearman's rank correlation can be used to determine which two subjects share the most similar grading and student skill requirements.
**Answer:**  
To determine which subjects share similar grading/skill requirements:
1.  Collect the marks of all candidates in the three subjects (e.g., Math, Physics, and English).
2.  Rank the students separately in each of the three subjects.
3.  Calculate Spearman's Rank Correlation Coefficient ($R$) between each pair of subjects:
    *   $R_{\text{Math, Physics}}$
    *   $R_{\text{Math, English}}$
    *   $R_{\text{Physics, English}}$
4.  Compare the coefficients:
    *   The pair of subjects with the **highest positive rank correlation coefficient** (closest to $+1$) indicates that students who ranked high in one subject also ranked high in the other. This suggests that these two subjects require highly similar cognitive skills (e.g., Math and Physics) and share similar evaluation standards.
    *   A coefficient near $0$ would suggest completely independent skills (e.g., Math and English).

## 📚 Part 2: Additional Exam Practice Questions & Answers
### Q16. What is Rank Correlation? Write its formula.
**Answer:** Spearman's Rank Correlation Coefficient ($R$) is used to measure the relationship between qualitative variables (ranks/attributes) like beauty, intelligence, or preferences.
* **Formula**:
  $$R = 1 - rac{6 \sum D^2}{N(N^2 - 1)}$$
  Where $D$ is the difference between ranks, and $N$ is the number of pairs.

### Q17. Explain the degrees of correlation.
**Answer:**
* Perfect Correlation: $r = \pm 1$
* High Correlation: $0.75 \le |r| < 1$
* Moderate Correlation: $0.25 \le |r| < 0.75$
* Low Correlation: $0 < |r| < 0.25$
* Zero Correlation: $r = 0$

### Q18. State two properties of Karl Pearson's coefficient of correlation.
**Answer:**
1. It is independent of change of scale and origin.
2. The value of $r$ always lies between $-1$ and $+1$ (inclusive).
