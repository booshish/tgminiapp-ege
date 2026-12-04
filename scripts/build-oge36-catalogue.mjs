/** Editorial catalogue of mathematical methods, not a second task bank.
 * Source scans/OCR stay private. No import, release, Task or application writes.
 * Counts are reviewed only for 6/10/14/21; other number slots stay unresolved.
 */
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const sourceHashes=['f2ec42d180b7e924eded85a7f1cfe1cb113fd2874d89bb8f6205ad79625608c0','3705b1ba85f47e8d5fda2fbd9c6a0b57b1c6eb256c76944123f54de99dff5eaf','7e2e3d75230ea0cdd965d5f2e254a549879b0f16825cd5aff6b34661e57ca0ff','308a885655bb75b1cad587e1a558f2c15483f2a61875cbe37a8160a9c85550b7'];
const models=[];
const reviewedNumbers=[6,10,14,21];
function model(number,id,variants,title,skill,mathModel,parameters,dependencies,answerMethod,constraints,resources=[]){
  models.push({id:`oge36-n${number}-${id}`,number,variants,count:variants.length,title,skill,mathModel,
    parameters,dependencies,answerMethod,constraints,resources,
    difficulty:{value:number>=20?'advanced':'standard',status:'editorial-estimate-not-official'},
    reviewStatus:'method-classified-not-original-answer-certified',
    generatorStatus:'not-created-catalogue-incomplete',taxonomyMapping:'pending-existing-taxonomy-review',
    independentAnswerCheck:'Required for each future Task; model classification is not an answer verification.'});
}
model(10,'count-ratio',[1,2,3,4,7,8,15,16,31,32,35,36],
  'Доля заданной категории при равновозможном выборе','Составить пространство равновозможных исходов',
  'P=m/N; N может быть суммой размеров непересекающихся категорий.',
  ['численности категорий','выбранная категория','позиция в случайной перестановке'],
  ['N=sum(n_i)','m — численность выбранной категории; 0<=m<=N'],
  'Точная рациональная дробь m/N; для случайной перестановки использовать симметрию позиции.',
  ['N>0, целые неотрицательные количества','Равновозможность должна следовать из условия. Близость такси сама по себе её не гарантирует: в новом условии явно задавать равновероятный выбор.','Для десятичного ответа контролировать конечность дроби либо явно задавать округление.']);
model(10,'complement-count',[5,6,11,12,21,22,29,30],
  'Дополнение категории до целого','Вычислить число противоположных исходов',
  'P=(N-k)/N, где k — число исключаемых исходов.',
  ['общее количество','число исключаемых объектов','состав категорий'],['N-k>=0','если N не задано, N=sum(n_i)'],
  'Сравнить прямую долю оставшихся объектов с 1-k/N.',
  ['Не путать численность выбранной и исключённой категории','Выбор равновозможный, N>0','Решение должно объяснять, почему используется дополнение.']);
model(10,'remainder-allocation',[9,10,17,18,23,24,27,28],
  'Неизвестная группа из остатка','Восстановить численность нужной группы из распределения',
  'r=N-sum(a_i); при равном делении остатка на q групп P=(r/q)/N.',
  ['N','известные группы a_i','число равных оставшихся групп q','запрашиваемая группа'],['r>=0','r кратно q','q>=1'],
  'Вычислить размеры всех групп и проверить их сумму N; затем взять долю нужной группы.',
  ['Различать одну остаточную группу и несколько равных групп','Случайный порядок не должен заменяться неравномерным выбором дня.']);
model(10,'opposite-probability',[13,14],
  'Противоположное событие по известной вероятности','Использовать сумму вероятностей противоположных событий',
  'P(not A)=1-P(A).',['p в [0,1]'],['p+q=1'],
  'Точно вычесть p из единицы и независимо проверить сумму.',
  ['События действительно противоположны, а не просто несовместимы.']);
model(10,'digit-pairs',[19,20],
  'Сумма двух случайных цифр','Подсчитать подходящие упорядоченные пары',
  'P=|{(a,b):0<=a,b<=9, a+b=s}|/100.',
  ['допустимая сумма s','число разрядов — строго два в этой модели'],['0<=s<=18','оба разряда независимы и равномерны'],
  'Полный перебор 100 пар; независимая проверка треугольным распределением количества пар.',
  ['Явно допустить начальный ноль в паре цифр','Не выдавать перестановку цифр за новый прототип.']);
model(10,'union-with-remainder',[25],
  'Объединение с категорией, найденной из остатка','Сочетать восстановление остатка и сложение непересекающихся событий',
  'u=(N-a-b-c)/2; P=(a+u)/N.',
  ['N','три заданных количества','выбранная известная категория'],['N-a-b-c>=0','остаток чётный','категории не пересекаются'],
  'Составить все пять численностей, проверить сумму и перечислить благоприятные категории.',
  ['Не округлять число объектов','Равенство двух остаточных групп должно быть указано.']);
model(10,'disjoint-union',[26],
  'Объединение двух явно заданных категорий','Сложить вероятности непересекающихся исходов',
  'P=(a+b)/N.', ['N','a','b','остальные категории'],['a+b<=N','a,b>=0'],
  'Сравнить (a+b)/N с a/N+b/N.',
  ['Непересекаемость категорий обязательна','Другие распределения в условии не должны противоречить N.']);
model(10,'nested-events',[33,34],
  'Разность вероятностей вложенных событий','Вычесть вероятности вложенных событий с проверкой границ',
  'P(a<T<=b)=P(T>a)-P(T>b).',
  ['a<b','p_a','p_b'],['1>=p_a>=p_b>=0'],
  'Разбить событие T>a на непересекающиеся a<T<=b и T>b.',
  ['Для строгого a<T<b необходимо отдельно исключить атом вероятности в b. В новом условии либо использовать <=b, либо явно дать непрерывность/нулевую вероятность равенства.']);

model(14,'interpolate-term',[1,2,21,23,24],
  'Член арифметической прогрессии по двум известным членам','Восстановить постоянную разность и найти другой член',
  'd=(a_j-a_i)/(j-i); a_k=a_i+(k-i)d.',
  ['i,j,k','a_i,a_j','единицы времени/индекса'],['i!=j','численности и места целые; d согласована с данными'],
  'Проверить найденный d подстановкой в оба исходных члена, затем вычислить a_k.',
  ['Не путать номер года с количеством прошедших лет','Все бытовые значения положительны.']);
model(14,'grid-spiral',[3,4],
  'Длина ломаной из пар звеньев','Распознать повторение каждого слагаемого в возрастающей последовательности',
  'Длины 1,1,2,2,...,L,L; сумма L(L+1).',
  ['целая длина L','единица клетки'],['ровно два звена каждой длины','число звеньев 2L'],
  'Сравнить явную сумму пар звеньев с L(L+1); отдельно сверить рисунок и число звеньев.',
  ['Собственная схема должна однозначно задавать начало, направление и число звеньев','Нельзя переносить рисунок из PDF.'],['original-grid-polyline-image']);
model(14,'ramp-plateau-rounding',[5,6],
  'Возрастание, плато и убывание с округлением упаковок','Сложить две прогрессии и постоянный участок без двойного учёта границ',
  'r=(M-a)/d; S=2*sum(a+j*d,j=0..r-1)+h*M; упаковки=ceil(S/C).',
  ['a','M','d','длительность плато h','ёмкость C'],['(M-a) кратно d','h — полное число дней на максимуме','a,M,d,C>0'],
  'Независимо перечислить дневные значения и сравнить с формулой суммы и целочисленным потолком.',
  ['Не давать выдуманные лечебные рекомендации: для нового сюжета использовать, например, технический дозатор','Не считать первый и последний день плато дважды.']);
model(14,'joined-squares',[7,8],
  'Объединение квадратных элементов в ряд','Учитывать потерю двух мест при каждом соединении',
  'f(n)=4n-2(n-1)=2n+2.',
  ['число квадратных элементов n','масштаб собственного рисунка'],['соединение строго по одной стороне','ряд без разветвлений'],
  'Сравнить подсчёт внешних сторон с линейной формулой для n=1,2,3 и произвольного n.',
  ['Нельзя незаметно менять форму соединения.'],['original-joined-squares-schematic']);
model(14,'geometric-term',[9,10,31],
  'Член геометрической прогрессии','Применить число полных интервалов изменения',
  'A=A0*q^k; k=t/tau.',
  ['A0','q','tau','t'],['t кратно tau','q>0','для распада 0<q<1; для роста q>1'],
  'Сравнить последовательное умножение по интервалам со степенной формулой.',
  ['Не прибавлять один лишний период к начальному моменту','Округление только по явно заданному правилу.']);
model(14,'arithmetic-sum',[11,12,17,18,22,27,28,35],
  'Сумма арифметической прогрессии','Перейти от приращения за шаг к сумме за несколько шагов',
  'S_n=n*(2a1+(n-1)d)/2; при остановке сначала определить последний неотрицательный член.',
  ['a1','d','n или условие окончания'],['все длины/числа мест неотрицательны','n целое положительное'],
  'Сравнить явное суммирование членов с формулой; для остановки проверить последний шаг отдельно.',
  ['Не путать путь за отдельную секунду и полный путь','Для отрицательного d не продолжать последовательность после остановки.']);
model(14,'geometric-threshold',[13,14],
  'Первый член геометрической прогрессии ниже порога','Найти минимальный целый номер, удовлетворяющий строгому условию',
  'min n>=1: a1*q^(n-1)<H, 0<q<1.',
  ['a1','q','H'],['одинаковые единицы длины','a1,H>0','0<q<1'],
  'Последовательный перебор с проверкой соседних n-1 и n; логарифм использовать только как вспомогательную оценку.',
  ['Строгое и нестрогое сравнение дают разные граничные ответы.']);
model(14,'affine-rate',[15,16,33,34],
  'Линейное изменение по постоянной удельной скорости','Перевести единицы и применить постоянное изменение на единицу аргумента',
  'y(x)=y0+r*(x-x0).',
  ['x0','y0','r','целевое x'],['r согласовано с двумя контрольными измерениями','единицы времени/высоты приведены к общей системе'],
  'Проверить исходную и целевую точки; независимо пересчитать через число полных единиц изменения.',
  ['Снижение высоты и повышение давления требуют противоположных знаков','Отставание часов — величина ошибки, не показание циферблата.']);
model(14,'inverse-geometric-start',[19,20],
  'Начальное количество по конечному','Обратить многократное умножение',
  'A0=A_k/q^k.',
  ['целые A_k,q,k'],['A_k кратно q^k для счётных объектов','k>=0','q>1'],
  'Деление сопоставить с обратным последовательным делением и проверкой A0*q^k.',
  ['Каждый цикл применяется ко всей популяции; это должно быть явным допущением модели.']);
model(14,'arithmetic-term',[25,26,36],
  'Значение после заданного числа линейных шагов','Вычислить член арифметической прогрессии с верным начальным индексом',
  'a_n=a1+(n-1)d; для времени от t=0: T(t)=T0+t*d.',
  ['a1 или T0','d','n или t'],['номер n>=1; время t>=0','числа мест целые положительные'],
  'Сравнить формулу с пошаговым изменением от начального состояния.',
  ['Отрицательная температура допустима, отрицательное количество мест — нет','Не смешивать начальный момент 0 и первый член с номером 1.']);
model(14,'arithmetic-threshold',[29,30],
  'Номер члена с заданным значением','Решить линейное уравнение для номера',
  'n=1+(A-a1)/d.',
  ['a1','A','d'],['d>0','(A-a1)/d — целое неотрицательное число'],
  'Подставить n и проверить соседний член.',
  ['Для формулировки «достигнет» нужна точная достижимость, а не округление','Не представлять математический сюжет медицинской рекомендацией.']);
model(14,'geometric-complement',[32],
  'Количество преобразованного вещества','Вычесть остаток геометрического распада из начального количества',
  'B=A0*(1-q^k).',
  ['A0','q','k','длительность периода'],['0<q<1','сохранение массы прямо оговорено','k — число полных периодов'],
  'Просуммировать преобразованную долю по отдельным этапам и проверить A+B=A0.',
  ['Не подменять количество образовавшегося вещества остатком исходного.']);

model(21,'half-route-comparison',[1,2],
  'Сравнение постоянной скорости и двух половин пути','Приравнять времена движения по одному расстоянию',
  '2/v=1/(v+d)+1/b.',
  ['d','b','общая длина пути S при необходимости'],['v>0','v+d>0','b>0'],
  'Решить полученное квадратное уравнение, затем независимо сравнить времена S/v и S/(2(v+d))+S/(2b).',
  ['Единственный физически допустимый корень','Доли пути, не времени, равны половине.']);
model(21,'dry-mass',[3,4],
  'Сохранение сухого вещества','Составить баланс неизменной сухой массы',
  'M_fresh*(1-w_fresh)=M_dry*(1-w_dry).',
  ['доли воды','одна известная масса','направление искомой массы'],['0<=w_dry<w_fresh<1','массы положительны'],
  'Вычислить неизвестную массу и независимо сопоставить сухие массы до и после.',
  ['Проценты переводить в доли','При сушке масса не должна увеличиваться при этих предпосылках.']);
model(21,'river-time-difference',[5,6,33,34],
  'Разница времён по и против течения','Учесть скорости относительно берега и разность времён',
  'S/(v-c)-S/(v+c)=delta.',
  ['S','c','delta'],['S,c,delta>0','v>c'],
  'Решить уравнение и независимо проверить оба времени и их разность.',
  ['Исключить v<=c','Одинаковое расстояние в двух направлениях.']);
model(21,'opposite-trains',[7,8],
  'Полное прохождение встречных поездов','Использовать относительную скорость и сумму длин',
  'L_unknown=(v1+v2)*t-L_known после перевода скоростей в м/с.',
  ['v1','v2','t','известная длина'],['положительные скорости и время','неизвестная длина положительна'],
  'Проверить (L1+L2)/(v1+v2)=t в согласованных единицах.',
  ['Не путать прохождение мимо точки и мимо поезда','Оригинальный экземпляр должен обосновывать единицы и относительную скорость.']);
model(21,'weighted-average-speed',[9,10,19,20],
  'Средняя скорость по нескольким участкам','Разделить полный путь на полное время',
  'v_avg=sum(S_i)/sum(S_i/v_i); частный случай равных половин 2v1v2/(v1+v2).',
  ['S_i','v_i','число участков'],['S_i,v_i>0','половины относятся к расстоянию'],
  'Явно сложить времена; сравнить общий расчёт с гармонической формулой для равных половин.',
  ['Не использовать арифметическое среднее скоростей без равных времён.']);
model(21,'equal-work-rate-difference',[11,12,13,14,23,24,31,32,35,36],
  'Одинаковый объём работы при разных скоростях','Выразить длительность как объём, делённый на скорость, и найти скорость',
  'Q/x-Q/(x+d)=delta; искомая скорость x либо x+d.',
  ['Q','d','delta','какая скорость запрошена','единицы объёма/пути/изделий'],['Q,d,delta>0','x>0'],
  'Решить квадратное уравнение; независимая проверка по прямой разности двух длительностей.',
  ['Велосипеды, автомобили, трубы и работники не объявляются разными прототипами только из-за сюжета','Минуты и часы согласовать до составления уравнения','Отобрать единственный положительный корень и ответить именно на заданный вопрос.']);
model(21,'river-roundtrip-total',[15,16],
  'Полное время рейса с остановкой','Составить сумму времён движения и стоянки',
  'S/(v+c)+S/(v-c)+h=T; неизвестным может быть v или c.',
  ['S','h','T','одна известная скорость','тип неизвестной скорости'],['T>h>=0','v>c>=0'],
  'После алгебраического решения пересчитать каждый этап и сумму T.',
  ['Не включать стоянку в время движения','Для неизвестного c сохранить ограничение 0<c<v.']);
model(21,'dilution',[17],
  'Разбавление чистой водой','Сохранить количество растворённого вещества при добавлении растворителя',
  'p_new=V*p/(V+W).',
  ['V','W','p'],['V>0','W>0','0<p<=1'],
  'Проверить количество вещества до и после и уменьшение концентрации.',
  ['Для литров явно оговаривать аддитивность объёмов и смысл концентрации; безопаснее использовать массы и массовые доли.']);
model(21,'mixture-known-fractions',[18],
  'Смешивание растворов известной концентрации','Найти взвешенную среднюю концентрацию',
  'p=(m1*p1+m2*p2)/(m1+m2).',
  ['m1','m2','p1','p2'],['m1,m2>0','p1,p2 in [0,1]'],
  'Проверить массу вещества и попадание результата между p1 и p2.',
  ['Не использовать простое среднее при разных массах','Не смешивать массовые и объёмные доли без дополнительного условия.']);
model(21,'circular-checkpoints',[21,22],
  'Круговая трасса и сообщения о прохождении круга','Приравнять две записи длины круга с разными временами',
  'L=v*T+r=(v+d)*(T-tau).',
  ['T','tau','r','d'],['T>tau>0','r,d>0','все времена и расстояния приведены к одной системе'],
  'Решить линейное уравнение; независимо проверить положительность скорости, обе записи L и условие незавершённого круга.',
  ['Сообщение о времени финиша не равно моменту встречи бегунов','Сначала проверять, что r<L.']);
model(21,'infer-mixture-fractions',[25,26],
  'Две неизвестные концентрации по двум смешиваниям','Составить два независимых линейных баланса',
  'm1*x+m2*y=(m1+m2)*p; x+y=2q.',
  ['m1','m2','p','q','искомый сосуд'],['m1,m2>0','m1!=m2','полученные x,y in [0,1]'],
  'Решить систему и независимо проверить оба смешивания по рассчитанным долям.',
  ['Если m1=m2, система может не определять концентрации однозначно','Один и тот же компонент и одинаковое определение процентов в обоих опытах.']);
model(21,'raft-delayed-boat',[27,28],
  'Плот и лодка с задержкой старта','Согласовать полное время плота с рейсом лодки',
  'D/c=t_delay+S/(v+c)+S/(v-c).',
  ['S','D','c','t_delay'],['0<D<S','c>0','D/c>t_delay','v>c'],
  'Решить уравнение; независимо сопоставить пройденный плотом путь с полным временем рейса лодки.',
  ['Плот движется со скоростью течения','Различать расстояние между пристанями и путь плота.']);
model(21,'meeting-with-stop',[29,30],
  'Движение навстречу с остановкой','Составить баланс расстояния, учитывая разное время в движении',
  'v1*(T-h)+v2*T=S; ответ может быть v2*T.',
  ['S','v1','v2','h'],['S,v1,v2>0','0<h<T','S>v2*h'],
  'Вычислить T и расстояния обоих участников; проверить сумму S и фактическую возможность остановки до встречи.',
  ['Время остановки привести к тем же единицам','Условие должно исключать встречу до окончания остановки.']);

model(6,'mixed-fraction-divisor',[1,2],
  'Деление на разность дробных чисел','Преобразовать смешанные числа и выполнить действия по порядку',
  'Q=(M+a/b)/(c/d-(N+e/f)).',
  ['целые части','числители и знаменатели'],['b,d,f>0','делитель c/d-N-e/f!=0'],
  'Точная рациональная арифметика; независимо раскрыть скобки и проверить обратное умножение.',
  ['Не путать смешанное число и произведение','Для обычного числового ответа выбирать конечную десятичную дробь.']);
model(6,'scientific-powers',[3,4],
  'Степень числа в стандартном виде','Использовать правила степени произведения и сложения показателей',
  '(a*10^p)^m*(b*10^q)=a^m*b*10^(p*m+q).',
  ['a','b','целые p,q','m=2 для представленного подтипа'],['все множители согласованы с итоговым порядком величины'],
  'Сравнить вычисление через точные дроби и через отдельные коэффициенты и показатели.',
  ['Отрицательный показатель не означает отрицательное значение','Контролировать величину результата и читаемость записи.']);
model(6,'fraction-square-difference',[5,6],
  'Квадрат дроби и вычитание','Возвести числитель и знаменатель в квадрат и привести дроби к общему знаменателю',
  '(a/b)^2-c/d.',
  ['a,b,c,d'],['b,d>0'],
  'Сравнить точные рациональные операции с вычислением единой дроби (a^2*d-c*b^2)/(b^2*d).',
  ['Сокращать только общие множители','Конечный десятичный ответ либо явное правило кодирования ответа.']);
model(6,'signed-decimal-order',[7,8,33,34],
  'Действия с отрицательными десятичными числами','Соблюсти приоритет умножения/деления и знаки',
  'a +/- b*c либо a +/- b/c, где один операнд может быть отрицательным.',
  ['знаковые десятичные операнды','умножение или деление'],['для деления c!=0'],
  'Масштабировать десятичные числа до целых и проверить выражение точными дробями.',
  ['Не объявлять смену сюжета или знака самостоятельным новым прототипом','Исключить неоговорённое округление.']);
model(6,'fraction-product-divisor',[9,10],
  'Деление дроби на произведение дробей','Заменить деление умножением на обратное произведение',
  '(a/b)/((c/d)*(e/f)).',
  ['шесть целых параметров'],['b,d,f>0','c*e!=0'],
  'Сравнить последовательную рациональную арифметику с a*d*f/(b*c*e).',
  ['Скобки должны однозначно задавать весь делитель','После сокращения итог должен соответствовать формату краткого ответа.']);
model(6,'fraction-brackets-product',[11,12,19,20,21,22],
  'Сумма или разность дробей с последующим умножением','Выполнить действие в скобках и умножить результат',
  '(a/b +/- c/d)*(e/f), включая целый множитель f=1.',
  ['числители','знаменатели','знак в скобках','множитель'],['b,d,f>0'],
  'Сравнить расчёт скобок с распределительным законом a*e/(b*f) +/- c*e/(d*f).',
  ['Сокращение не должно нарушать сумму','Контролировать конечность десятичной записи, если не задано иное кодирование.']);
model(6,'decimal-difference',[13,14],
  'Разность десятичных чисел','Вычесть числа с выравниванием разрядов',
  'a-b.', ['десятичные a,b','число знаков после запятой'],['масштаб 10^k общий для обоих операндов'],
  'Сравнить целочисленную разность после масштабирования с рациональным расчётом.',
  ['Не исключать отрицательные математические ответы без основания','Сохранять исходный базовый уровень сложности.']);
model(6,'compound-denominator',[15,16,29,30],
  'Десятичное число над составным дробным знаменателем','Сначала вычислить весь знаменатель',
  'A/(b/c-d) либо A/(d-b/c).',
  ['A','b','c','d','порядок вычитания'],['c!=0','итоговый знаменатель!=0'],
  'Сравнить дробный расчёт с A*c/(b-c*d) или A*c/(c*d-b).',
  ['Сохранить направление вычитания','Формула должна визуально показывать полный знаменатель.']);
model(6,'decimal-product-quotient',[17,18,23,24],
  'Частное и произведения десятичных чисел','Перевести конечные десятичные числа в точные дроби',
  'a/b, a/(b*c) либо (a*b)/c.',
  ['десятичные a,b,c','структура частного'],['все делители ненулевые'],
  'Сопоставить сокращение десятичных дробей с целочисленным вычислением после общего масштабирования.',
  ['Не считать перемещение одной цифры новым прототипом','Скобки и дробная черта должны исключать неоднозначный порядок действий.']);
model(6,'reduced-numerator',[25,26],
  'Числитель несократимой дроби','Выполнить действие, сократить результат и закодировать ответ числителем',
  'r=a/b+c/d=p/q после сокращения; ответ p, не значение r.',
  ['числители','знаменатели'],['b,d>0','q>0','gcd(|p|,q)=1'],
  'Независимо проверить НОД и равенство p/q исходной сумме.',
  ['Нельзя использовать обычный десятичный ключ вместо требуемого числителя','В условии явно назвать, какую часть дроби требуется ввести.']);
model(6,'negative-base-powers',[27,28],
  'Сумма с целыми степенями отрицательного основания','Учесть чётность показателя и приоритет возведения в степень',
  'a*(-10)^k+b*(-10)^l+c.',
  ['точные десятичные коэффициенты','целые неотрицательные показатели','свободное слагаемое'],['знаки относятся к основанию в скобках'],
  'Сравнить прямое целочисленное возведение в степень с разбором знака по чётности.',
  ['Не смешивать (-10)^k и -(10^k)','Ограничить размер чисел уровнем вычислительного задания.']);
model(6,'three-fraction-combination',[31,32],
  'Три обыкновенные дроби','Привести несколько слагаемых к общему знаменателю',
  'a/b +/- c/d +/- e/f.',
  ['шесть целых параметров','знаки'],['b,d,f>0'],
  'Сопоставить рациональную сумму с целочисленным числителем на НОК знаменателей.',
  ['После сокращения проверить формат записи ответа','Водяной знак не должен подменять оператор при чтении источника.']);
model(6,'given-denominator-numerator',[35,36],
  'Числитель дроби с заданным знаменателем','Найти равную дробь с требуемым знаменателем',
  'r=a/b +/- c/d=p/q в несократимом виде; ответ p*(D/q).',
  ['a,b,c,d','заданный знаменатель D'],['b,d,D>0','D кратно сокращённому знаменателю q'],
  'Проверить целочисленность числителя и равенство полученной дроби исходному выражению.',
  ['Не перепутать с числителем несократимой дроби','Не выбирать D, для которого целого числителя не существует.']);

const contexts=[
  ['routes',[1,2,13,14,21,22],'Дорожные сети, длины маршрутов и время'],
  ['greenhouses',[3,4,25,26],'Геометрическая модель теплицы'],
  ['plots',[5,6,19,20],'План участка и масштаб'],
  ['apartments',[7,8,29,30],'План квартиры, площади и закупки'],
  ['electricity',[9,10],'Таблицы потребления и тарифов'],
  ['tyres',[11,12,33,34],'Маркировка шин, единицы и стоимость'],
  ['paper',[15,16,31,32],'Форматы бумаги, подобие и площади'],
  ['sauna',[17,18,35,36],'Размеры помещения и выбор оборудования'],
  ['pizza',[23,24],'Площади кругов и сравнение стоимости'],
  ['umbrella',[27,28],'Развёртка зонта и геометрические измерения'],
].map(([id,variants,title])=>({id,title,variants,count:variants.length,
  status:'context-only-not-a-complete-number-1-to-5-prototype',
  resources:'Original drawings/tables and a consistent set of five tasks must be reviewed together.'}));

export function buildCatalogue(ocrDirectory){
  const dir=resolve(ocrDirectory),manifest=JSON.parse(readFileSync(resolve(dir,'manifest.json'),'utf8'));
  assert.deepEqual(manifest.parts.map(p=>p.sha256),sourceHashes,'Different scans require a new survey');
  assert.deepEqual(manifest.parts.map(p=>p.pages),[60,61,61,43]);
  const boundaries=JSON.parse(readFileSync(resolve(dir,'boundary-review.json'),'utf8'));
  assert.equal(boundaries.length,3);boundaries.forEach(b=>assert.ok(b.identical&&b.leftHash===b.rightHash));
  const pages=[];
  for(const part of manifest.parts){
    const files=readdirSync(dir).filter(n=>new RegExp(`^part${part.part}-p\\d{3}\\.txt$`).test(n)).sort();
    assert.equal(files.length,part.pages,'OCR incomplete; resume extraction, do not invent missing pages');
    for(let i=0;i<files.length;i++){
      if(part.part>1&&i===0)continue; // Proven duplicate boundary page, not another task occurrence.
      const text=readFileSync(resolve(dir,files[i]),'utf8');
      pages.push({part:part.part,pdfPage:i+1,sourcePage:pages.length+1,text});
    }
  }
  const starts=pages.flatMap((p,i)=>{const m=p.text.slice(0,500).match(/ВАРИАНТ\s*(\d+)/u);
    return m&&p.text.slice(0,900).includes('ЧАСТЬ 1')?[{variant:Number(m[1]),index:i}]:[];});
  assert.deepEqual(starts.map(s=>s.variant),Array.from({length:36},(_,i)=>i+1));
  const variants=starts.map((s,i)=>{
    const end=i+1<starts.length?starts[i+1].index:pages.findIndex((p,j)=>j>s.index&&p.text.slice(0,300).includes('ОТВЕТЫ'));
    assert.ok(end>s.index);const range=pages.slice(s.index,end);
    return {variant:s.variant,sourcePages:range.map(p=>({part:p.part,pdfPage:p.pdfPage,sourcePage:p.sourcePage})),
      sharedContextId:contexts.find(c=>c.variants.includes(s.variant)).id};
  });
  for(const number of reviewedNumbers){
    assert.deepEqual(models.filter(m=>m.number===number).flatMap(m=>m.variants).sort((a,b)=>a-b),Array.from({length:36},(_,i)=>i+1),`Every variant must be assigned exactly once for ${number}`);
  }
  const numbers=Array.from({length:25},(_,i)=>({number:i+1,
    status:reviewedNumbers.includes(i+1)?'method-survey-complete':'needs-source-review',
    reviewedVariants:reviewedNumbers.includes(i+1)?Array.from({length:36},(_,i)=>i+1):[],
    prototypeIds:models.filter(m=>m.number===i+1).map(m=>m.id),
    prototypeCount:reviewedNumbers.includes(i+1)?models.filter(m=>m.number===i+1).length:null,
    blockedReasons:reviewedNumbers.includes(i+1)?['No Task generation until all 25 numbers have a complete source survey.']:
      [i+1<=5?'Each linked set and every per-number skill still need review; context grouping alone is not a prototype catalogue.':'Equations, signs, figures and all distinct solution strategies need visual/editorial review; OCR alone is not confirmation.']}));
  const inventory={schemaVersion:1,exam:'ОГЭ',subject:'math',sourceModelYear:2027,officialModelStatus:'existing-project-draft-not-final',
    status:'PARTIAL-CATALOGUE-NOT-A-RELEASE',source:{title:'ОГЭ. Математика. 36 вариантов, под редакцией И. В. Ященко, 2027',
      role:'user-provided-structural-reference-not-an-official-specification',parts:manifest.parts,boundaries,
      pdfPages:225,uniqueSourcePages:pages.length,sourceVariantCount:36,sourceTaskSlotCount:900,
      rights:'No permission to republish original statements/images/solutions established; only original summaries of mathematical methods are stored.'},
    coverage:{reviewedNumbers:reviewedNumbers.length,reviewedOccurrences:reviewedNumbers.length*36,unresolvedOccurrences:900-reviewedNumbers.length*36,fullyClassifiedAllNumbers:false},
    contexts,variants,numbers,prototypes:models,
    occurrences:variants.flatMap(v=>numbers.map(n=>({id:`oge36-v${v.variant}-n${n.number}`,
      variant:v.variant,number:n.number,sourceVariant:v.variant,
      prototypeId:models.find(p=>p.number===n.number&&p.variants.includes(v.variant))?.id??null,
      status:n.reviewedVariants.includes(v.variant)?'method-classified':'needs-source-review'}))),
    remainingNumbers:numbers.filter(n=>!n.reviewedVariants.length).map(n=>n.number),
    release:{generationAllowed:false,reason:'Complete the full catalogue first, as required by the user.',
      generatedTasks:0,importedTasks:0,publishedTasks:0,existingBankPausePreserved:true},
    repositoryAudit:{baseline:'9a2e105',agentsInstructions:'No AGENTS.md found in the repository or workspace ancestors.',
      storage:'src/lib/tasks.ts: Task; public/task-packages: immutable JSON; src/lib/task-package-index.ts: hash-pinned lazy metadata.',
      intake:'scripts/import-tasks.mjs -> .content-staging -> reviewed releasePilot; not a new importer.',
      ids:'Unique stable IDs and exact review fingerprints; published IDs and shards are immutable.',
      taxonomy:'src/lib/task-taxonomy.ts and src/lib/content/task-taxonomy-data.ts; editorial catalogue IDs are not runtime subtype IDs.',
      linkedSets:'Task.sharedConditionId exists, but general linked OGE 1–5 math sets need explicit completeness/cross-reference checks; the current special shared-text split is Russian-only.',
      media:'Only typed right-triangle diagram and text resources currently render. Arbitrary image/audio fields are rejected by intake. No supported author graph/map/table-image renderer was found.',
      evaluation:'Existing number/set/text rules and self-check second part must be reused. No new expert grading claimed.',
      availability:'taskBankAvailable=false. Profile EGE expansion remains paused. Do not reactivate old tasks to demonstrate a new batch.'},
    continuation:{phase:'stage-1-incomplete',nextNumber:7,
      remainingNumbers:numbers.filter(n=>!n.reviewedVariants.length).map(n=>n.number),
      privateOcrCache:'/workspace/scratch/oge36-ocr',
      cachedOcr:'All 225 pages have TXT and TSV; cache resume verified. Do not redo OCR unless source/config changes.',
      workflow:['Review all 36 occurrences of number 7 visually, then 8/9/11/12/13/15–20/22–25 and each linked 1–5 set.',
        'Add source-reviewed method assignments to scripts/build-oge36-catalogue.mjs, never paste original prompts or answers.',
        'Run node scripts/build-oge36-catalogue.mjs /workspace/scratch/oge36-ocr and node scripts/check-oge36-catalogue.mjs.',
        'Only after --require-complete succeeds: map catalogue to existing taxonomy and prepare a small original number-10 pilot.',
        'Use existing import/release and independent verification; implement only actually needed media/group support. Keep old bank hidden.'],
      noPilotBeforeComplete:true},
    privateOcr:{location:'external-workspace-cache-only',notCommitted:true,
      limitations:['No automatic certainty for fractions, roots, exponents, inequality signs, graph domains or figure labels.',
        'Part 2 page 16 has severe OCR reading-order errors; probability text there was visually checked.',
        'Published examples/answers from the book were not imported or used as project verification records.']}};
  return inventory;
}

if(process.argv[1]?.endsWith('build-oge36-catalogue.mjs')){
  assert.ok(process.argv[2],'Usage: node scripts/build-oge36-catalogue.mjs PRIVATE_OCR_DIRECTORY');
  const output=buildCatalogue(process.argv[2]);
  writeFileSync('docs/oge36-prototypes.json',JSON.stringify(output,null,2)+'\n');
  console.log(JSON.stringify({status:output.status,variants:output.variants.length,prototypes:models.length,...output.coverage}));
}
