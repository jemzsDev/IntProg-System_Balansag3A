# Activity 2: System Requirements

Problem
In LCC, employees set their performance targets at the beginning of each rating period and submit their accomplishments at the end using paper forms. Supervisors manually calculate the ratings, which takes time and may lead to errors. Employees also have difficulty understanding how their final performance ratings were calculated.
Our system, TargetLumina, aims to make this process easier by providing a digital platform where employees can manage their targets and accomplishments, supervisors can evaluate performance, and HR administrators can manage rating periods and monitor employee ratings.
Roles
- Role 1: HR Administrator
* Manages employee records.
* Opens and closes rating periods.
* Views all employee performance ratings.
* Manages the overall evaluation process.
- Role 2: Supervisor
* Views assigned employees.
* Reviews employee targets and accomplishments.
* Evaluates and rates employee performance.
* Gives scores based on quality, efficiency, and timeliness.
- Role 3: Employee
* Creates and manages their own performance targets.
* Records and updates their accomplishments.
* Views their own performance ratings.
Resources
- Resource 1: Employees
Fields:
* employee_id
* first_name
* last_name
* email
* password
* role
* department
* supervisor_id
- Resource 2: Targets
Fields:
* target_id
* employee_id
* period_id
* target_title
* description
* success_indicator
* target_date
* status
- Resource 3: Accomplishments
Fields:
* accomplishment_id
* target_id
* description
* accomplishment_date
* evidence
* status
Key Feature
Automatic Performance Rating Calculation
The system allows supervisors to rate each employee’s target using three criteria: Quality, Efficiency, and Timeliness. Each criterion receives a score from 1 to 5. The system calculates the average of these scores to get the final rating and its corresponding adjective, such as Outstanding or Very Satisfactory.
Why does PHP check it and not only React?
PHP checks the scores on the server to make sure they are valid and accurate. React is only responsible for the user interface, so users might manipulate data through the browser. PHP prevents invalid or unauthorized ratings from being submitted and saved to the database.
Rules
1. Employees can only create, view, update, and delete their own targets and accomplishments. They cannot rate their own performance.
2. Only the assigned supervisor can evaluate and rate an employee’s performance.
3. HR Administrators can manage employee records, open and close rating periods, and view all employee ratings.
4. Only authorized supervisors can submit performance ratings, and each score must be between 1 and 5.
5. Employees cannot access HR Administrator or Supervisor functions.
6. Employees and supervisors cannot modify records that belong to other employees or supervisors without proper authorization.
