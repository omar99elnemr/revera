import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cake, Loader2 } from 'lucide-react'
import { useBirthdays } from '@/hooks/useGuests.ts'
import type { BirthdayGuest } from '@/types/models.ts'
import { cn } from '@/lib/utils.ts'

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function BirthdaysView() {
  const navigate = useNavigate()
  const today = new Date()
  const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1)
  const [currentYear, setCurrentYear] = useState(today.getFullYear())

  const { data: guests, isLoading } = useBirthdays(currentMonth)

  const goPrev = () => {
    if (currentMonth === 1) { setCurrentMonth(12); setCurrentYear(y => y - 1) }
    else setCurrentMonth(m => m - 1)
  }
  const goNext = () => {
    if (currentMonth === 12) { setCurrentMonth(1); setCurrentYear(y => y + 1) }
    else setCurrentMonth(m => m + 1)
  }
  const goToday = () => {
    setCurrentMonth(today.getMonth() + 1)
    setCurrentYear(today.getFullYear())
  }

  const calendarWeeks = useMemo(() => {
    const weeks = []
    const firstDayOfMonth = new Date(currentYear, currentMonth - 1, 1).getDay()
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate()

    let currentDay = 1
    for (let i = 0; i < 6; i++) {
      const week = []
      for (let j = 0; j < 7; j++) {
        if ((i === 0 && j < firstDayOfMonth) || currentDay > daysInMonth) {
          week.push({ day: null, isToday: false, birthdays: [] as BirthdayGuest[] })
        } else {
          const isToday = currentDay === today.getDate() && currentMonth === (today.getMonth() + 1) && currentYear === today.getFullYear()
          const dayGuests = (guests || []).filter(g => g.day === currentDay)
          week.push({ day: currentDay, isToday, birthdays: dayGuests })
          currentDay++
        }
      }
      if (week.some(w => w.day !== null)) {
        weeks.push(week)
      }
    }
    return weeks
  }, [currentYear, currentMonth, guests, today])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">
          {monthNames[currentMonth - 1]} {currentYear}
        </h2>
        <div className="flex items-center gap-1">
          <button onClick={goPrev} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 transition">Previous</button>
          <button onClick={goToday} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 border border-gray-200 hover:bg-gray-50 bg-transparent transition">Today</button>
          <button onClick={goNext} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 transition">Next</button>
        </div>
      </div>

      <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
           <div className="flex justify-center py-16"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
        ) : (
          <div>
            <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50/50">
              {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day, i) => (
                <div key={day} className={cn("py-2.5 px-2 text-center text-xs font-semibold", i === 6 ? "text-red-500" : "text-gray-500")}>
                  {day}
                </div>
              ))}
            </div>

            {calendarWeeks.map((week, wi) => (
              <div key={wi} className="grid grid-cols-7 border-b border-gray-100 last:border-0 relative">
                {week.map((cell, ci) => (
                  <div key={ci} className={cn("min-h-[100px] p-1.5 border-r border-gray-100 last:border-0 relative transition-colors", cell.isToday && "bg-orange-50/30")}>
                    {cell.day && (
                      <div className="flex items-center gap-1 mb-1">
                        <span className={cn("text-xs font-semibold px-1.5 py-0.5 rounded-full", cell.isToday ? "bg-orange-500 text-white" : ci === 6 ? "text-red-500" : "text-gray-700")}>
                          {cell.day}
                        </span>
                        {cell.birthdays.length > 0 && <span className="w-2 h-2 rounded-full bg-orange-500"></span>}
                      </div>
                    )}
                    <div className="space-y-0.5 mt-1">
                      {cell.birthdays.map(b => (
                        <div key={b.id} onClick={() => navigate(`/guests/${b.id}`)} className="text-[10px] leading-tight px-1 py-1 rounded cursor-pointer truncate transition-colors hover:bg-orange-100 text-gray-700 font-medium">
                          <span className="text-orange-500 mr-0.5">•</span> {b.name}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {guests && guests.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm mt-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
            <Cake size={16} className="text-orange-500 mr-1.5" />
            {guests.length} Birthday{guests.length > 1 ? 's' : ''} in {monthNames[currentMonth - 1]}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {guests.map(b => (
              <div key={b.id} onClick={() => navigate(`/guests/${b.id}`)} className="flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors hover:bg-gray-50 border border-gray-100">
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 bg-gradient-to-br from-orange-400 to-orange-600 text-white">
                  {b.day}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-gray-900 truncate">{b.name}</div>
                  <div className="text-[10px] text-gray-500">{b.phone || 'No phone'}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-semibold text-orange-600">{b.visitCount}</div>
                  <div className="text-[9px] text-gray-400">visits</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
